import { AudioPreferences } from '../types/mandarin';

export interface RankedVoice {
  voice: SpeechSynthesisVoice;
  label: string;
  tier: 'neural' | 'enhanced' | 'standard';
  score: number;
}

export interface SpeechStatus {
  isSpeaking: boolean;
  currentText: string;
  activeParagraphIndex: number | null;
}

type StatusListener = (status: SpeechStatus) => void;

const DEFAULT_PREFS: AudioPreferences = {
  voiceURI: '',
  rate: 0.74,
  soulfulMode: true,
};

function scoreChineseVoice(v: SpeechSynthesisVoice): { score: number; tier: 'neural' | 'enhanced' | 'standard' } {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();

  let score = 0;
  let tier: 'neural' | 'enhanced' | 'standard' = 'standard';

  // Language match priority: zh-CN > zh-SG > zh-TW > generic zh
  if (lang === 'zh-cn' || lang === 'zh_cn') score += 50;
  else if (lang.startsWith('zh-sg')) score += 35;
  else if (lang.startsWith('zh-tw')) score += 25;
  else if (lang.startsWith('zh')) score += 15;
  else return { score: -1, tier: 'standard' };

  // Prioritize warm neural/online/enhanced voices
  if (name.includes('xiaoxiao') && (name.includes('natural') || name.includes('online'))) {
    score += 120;
    tier = 'neural';
  } else if (name.includes('yunxi') && (name.includes('natural') || name.includes('online'))) {
    score += 115;
    tier = 'neural';
  } else if (name.includes('xiaoyi') && (name.includes('natural') || name.includes('online'))) {
    score += 110;
    tier = 'neural';
  } else if (name.includes('natural') || name.includes('neural') || name.includes('online')) {
    score += 100;
    tier = 'neural';
  } else if (
    (name.includes('tingting') || name.includes('ting-ting') || name.includes('meijia') || name.includes('mei-jia')) &&
    (name.includes('enhanced') || name.includes('premium') || name.includes('siri'))
  ) {
    score += 95;
    tier = 'enhanced';
  } else if (name.includes('google') && (name.includes('普通话') || lang === 'zh-cn')) {
    score += 90;
    tier = 'enhanced';
  } else if (name.includes('tingting') || name.includes('ting-ting') || name.includes('xiaoxiao')) {
    score += 75;
    tier = 'enhanced';
  } else if (name.includes('huihui') || name.includes('yaoyao') || name.includes('kangkang')) {
    // Classic Windows desktop SAPI voices — workable fallback, lower than neural
    score += 40;
    tier = 'standard';
  }

  return { score, tier };
}

class ExpressiveSpeechEngine {
  private prefs: AudioPreferences = { ...DEFAULT_PREFS };
  private listeners: Set<StatusListener> = new Set();
  private status: SpeechStatus = {
    isSpeaking: false,
    currentText: '',
    activeParagraphIndex: null,
  };
  private playbackToken = 0;
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      // Prime voice list early
      window.speechSynthesis.getVoices();
    }
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public setPreferences(prefs: AudioPreferences) {
    this.prefs = { ...prefs };
  }

  public getPreferences(): AudioPreferences {
    return { ...this.prefs };
  }

  public getRankedMandarinVoices(): RankedVoice[] {
    if (!this.isSupported()) return [];
    const all = window.speechSynthesis.getVoices();
    const ranked: RankedVoice[] = [];

    for (const voice of all) {
      const { score, tier } = scoreChineseVoice(voice);
      if (score >= 0) {
        const cleanName = voice.name
          .replace(/^Microsoft\s+/i, '')
          .replace(/\s*-\s*Chinese\s*\([^)]+\)/i, '')
          .trim();
        const badge = tier === 'neural' ? 'Neural' : tier === 'enhanced' ? 'Warm' : 'Standard';
        ranked.push({
          voice,
          label: `${cleanName} (${badge})`,
          tier,
          score,
        });
      }
    }

    ranked.sort((a, b) => b.score - a.score);
    return ranked;
  }

  private resolveVoice(): SpeechSynthesisVoice | null {
    const ranked = this.getRankedMandarinVoices();
    if (ranked.length === 0) return null;
    if (this.prefs.voiceURI) {
      const chosen = ranked.find((r) => r.voice.voiceURI === this.prefs.voiceURI);
      if (chosen) return chosen.voice;
    }
    return ranked[0].voice;
  }

  public subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(next: Partial<SpeechStatus>) {
    this.status = { ...this.status, ...next };
    for (const listener of this.listeners) {
      listener(this.status);
    }
  }

  public stop() {
    this.playbackToken++;
    if (this.pauseTimer) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
    this.emit({ isSpeaking: false, currentText: '', activeParagraphIndex: null });
  }

  /**
   * Splits Mandarin prose into expressive clauses with natural breathing pauses & subtle pitch modulation.
   */
  private splitIntoSoulfulClauses(text: string): Array<{ clause: string; pauseMs: number; pitch: number }> {
    const raw = text.match(/[^，。？！、；]+[，。？！、；]?/g) ?? [text];
    return raw
      .map((c) => c.trim())
      .filter(Boolean)
      .map((clause) => {
        const lastChar = clause[clause.length - 1];
        if (lastChar === '？' || lastChar === '?') {
          return { clause, pauseMs: 420, pitch: 1.07 };
        }
        if (lastChar === '！' || lastChar === '!') {
          return { clause, pauseMs: 390, pitch: 1.05 };
        }
        if (lastChar === '。' || lastChar === '.') {
          return { clause, pauseMs: 460, pitch: 0.97 };
        }
        if (lastChar === '，' || lastChar === ',' || lastChar === '；') {
          return { clause, pauseMs: 310, pitch: 1.01 };
        }
        if (lastChar === '、') {
          return { clause, pauseMs: 270, pitch: 1.02 };
        }
        return { clause, pauseMs: 320, pitch: 1.0 };
      });
  }

  public speak(
    text: string,
    options?: {
      slow?: boolean;
      rateOverride?: number;
      soulfulOverride?: boolean;
      onEnd?: () => void;
    }
  ) {
    if (!text.trim() || !this.isSupported()) return;

    this.stop();
    const token = ++this.playbackToken;
    const baseRate = options?.rateOverride ?? (options?.slow ? Math.max(0.5, this.prefs.rate - 0.18) : this.prefs.rate);
    const useSoulful = options?.soulfulOverride ?? this.prefs.soulfulMode;
    const voice = this.resolveVoice();

    this.emit({ isSpeaking: true, currentText: text, activeParagraphIndex: null });

    const clauses = useSoulful
      ? this.splitIntoSoulfulClauses(text)
      : [{ clause: text, pauseMs: 0, pitch: 1.0 }];

    const speakIndex = (idx: number) => {
      if (token !== this.playbackToken) return;
      if (idx >= clauses.length) {
        this.emit({ isSpeaking: false, currentText: '', activeParagraphIndex: null });
        options?.onEnd?.();
        return;
      }

      const item = clauses[idx];
      const utt = new SpeechSynthesisUtterance(item.clause);
      utt.lang = voice?.lang || 'zh-CN';
      if (voice) utt.voice = voice;
      utt.rate = Math.min(1.05, Math.max(0.45, baseRate));
      utt.pitch = item.pitch;
      utt.volume = 1.0;

      utt.onstart = () => {
        if (token !== this.playbackToken) return;
        this.emit({ isSpeaking: true, currentText: item.clause });
      };

      utt.onend = () => {
        if (token !== this.playbackToken) return;
        if (idx < clauses.length - 1 && item.pauseMs > 0) {
          this.pauseTimer = setTimeout(() => speakIndex(idx + 1), item.pauseMs);
        } else {
          speakIndex(idx + 1);
        }
      };

      utt.onerror = () => {
        if (token !== this.playbackToken) return;
        this.emit({ isSpeaking: false, currentText: '', activeParagraphIndex: null });
      };

      window.speechSynthesis.speak(utt);
    };

    speakIndex(0);
  }

  /**
   * Narrates an entire multi-paragraph story, updating activeParagraphIndex live for highlighting.
   */
  public speakStory(paragraphs: string[], onComplete?: () => void) {
    if (!paragraphs.length || !this.isSupported()) return;

    this.stop();
    const token = ++this.playbackToken;
    const voice = this.resolveVoice();
    const baseRate = this.prefs.rate;
    const useSoulful = this.prefs.soulfulMode;

    const speakParagraph = (pIdx: number) => {
      if (token !== this.playbackToken) return;
      if (pIdx >= paragraphs.length) {
        this.emit({ isSpeaking: false, currentText: '', activeParagraphIndex: null });
        onComplete?.();
        return;
      }

      const pText = paragraphs[pIdx];
      this.emit({ isSpeaking: true, currentText: pText, activeParagraphIndex: pIdx });

      const clauses = useSoulful
        ? this.splitIntoSoulfulClauses(pText)
        : [{ clause: pText, pauseMs: 420, pitch: 1.0 }];

      const speakClause = (cIdx: number) => {
        if (token !== this.playbackToken) return;
        if (cIdx >= clauses.length) {
          this.pauseTimer = setTimeout(() => speakParagraph(pIdx + 1), 480);
          return;
        }

        const item = clauses[cIdx];
        const utt = new SpeechSynthesisUtterance(item.clause);
        utt.lang = voice?.lang || 'zh-CN';
        if (voice) utt.voice = voice;
        utt.rate = Math.min(1.05, Math.max(0.45, baseRate));
        utt.pitch = item.pitch;

        utt.onstart = () => {
          if (token !== this.playbackToken) return;
          this.emit({ isSpeaking: true, currentText: item.clause, activeParagraphIndex: pIdx });
        };

        utt.onend = () => {
          if (token !== this.playbackToken) return;
          if (cIdx < clauses.length - 1 && item.pauseMs > 0) {
            this.pauseTimer = setTimeout(() => speakClause(cIdx + 1), item.pauseMs);
          } else {
            speakClause(cIdx + 1);
          }
        };

        utt.onerror = () => {
          if (token !== this.playbackToken) return;
          this.emit({ isSpeaking: false, currentText: '', activeParagraphIndex: null });
        };

        window.speechSynthesis.speak(utt);
      };

      speakClause(0);
    };

    speakParagraph(0);
  }
}

export const speechEngine = new ExpressiveSpeechEngine();

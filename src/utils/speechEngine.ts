import { AudioPreferences } from '../types/mandarin';
import { BOY_AUDIO_MANIFEST } from '../data/boyAudioManifest';

export const STUDIO_BOY_VOICE_URI = 'studio:xiaole-boy';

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
  voiceURI: STUDIO_BOY_VOICE_URI,
  rate: 0.95, // Balanced soulful pace — not too fast and not too slow
  soulfulMode: true,
};

/**
 * Ranks fallback browser voices prioritizing young male / boy Mandarin voices
 * instead of female defaults.
 */
function scoreChineseVoice(v: SpeechSynthesisVoice): { score: number; tier: 'neural' | 'enhanced' | 'standard' } {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();

  let score = 0;
  let tier: 'neural' | 'enhanced' | 'standard' = 'standard';

  if (lang === 'zh-cn' || lang === 'zh_cn') score += 50;
  else if (lang.startsWith('zh-sg')) score += 35;
  else if (lang.startsWith('zh-tw')) score += 25;
  else if (lang.startsWith('zh')) score += 15;
  else return { score: -1, tier: 'standard' };

  // Strongly prioritize 小乐 (Yunxia) boy voice & warm male Mandarin voices first
  if (name.includes('yunxia') || name.includes('云夏')) {
    score += 300;
    tier = 'neural';
  } else if (name.includes('yunxi') || name.includes('云希')) {
    score += 220;
    tier = 'neural';
  } else if (name.includes('yunjian') || name.includes('yunyang') || name.includes('云健') || name.includes('云扬')) {
    score += 180;
    tier = 'neural';
  } else if (name.includes('kangkang') || name.includes('康康')) {
    score += 130;
    tier = 'enhanced';
  } else if (name.includes('natural') || name.includes('neural') || name.includes('online')) {
    score += 70;
    tier = 'neural';
  } else if (name.includes('google') && (name.includes('普通话') || lang === 'zh-cn')) {
    score += 55;
    tier = 'enhanced';
  } else {
    score += 20;
    tier = 'standard';
  }

  // Deprioritize female voices so boy/male voices always win as fallback
  if (
    name.includes('xiaoxiao') ||
    name.includes('xiaoyi') ||
    name.includes('huihui') ||
    name.includes('yaoyao') ||
    name.includes('晓晓') ||
    name.includes('晓伊')
  ) {
    score -= 40;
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
  private activeAudio: HTMLAudioElement | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        window.speechSynthesis.getVoices();
      });
    }
  }

  private ensureVoicesReady(callback: () => void) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      callback();
      return;
    }
    if (window.speechSynthesis.getVoices().length > 0) {
      callback();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
      callback();
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', finish);
    setTimeout(finish, 450);
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined';
  }

  public setPreferences(prefs: AudioPreferences) {
    this.prefs = { ...prefs };
  }

  public getPreferences(): AudioPreferences {
    return { ...this.prefs };
  }

  public isUsingStudioBoyVoice(): boolean {
    return !this.prefs.voiceURI || this.prefs.voiceURI === STUDIO_BOY_VOICE_URI;
  }

  public getRankedMandarinVoices(): RankedVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const all = window.speechSynthesis.getVoices();
    const ranked: RankedVoice[] = [];

    for (const voice of all) {
      const { score, tier } = scoreChineseVoice(voice);
      if (score >= 0) {
        const cleanName = voice.name
          .replace(/^Microsoft\s+/i, '')
          .replace(/\s*-\s*Chinese\s*\([^)]+\)/i, '')
          .trim();
        const badge = tier === 'neural' ? 'Neural' : tier === 'enhanced' ? 'Warm' : 'Browser';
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

  private resolveBrowserVoice(): SpeechSynthesisVoice | null {
    const ranked = this.getRankedMandarinVoices();
    if (ranked.length === 0) return null;
    if (this.prefs.voiceURI && this.prefs.voiceURI !== STUDIO_BOY_VOICE_URI) {
      const chosen = ranked.find((r) => r.voice.voiceURI === this.prefs.voiceURI);
      if (chosen) return chosen.voice;
    }
    return ranked[0].voice;
  }

  private getStudioAudioUrl(text: string): string | null {
    const rel = BOY_AUDIO_MANIFEST[text.trim()];
    if (!rel) return null;
    return `${import.meta.env.BASE_URL}${rel}`;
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
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.src = '';
      } catch {
        // ignore audio cleanup error
      }
      this.activeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.emit({ isSpeaking: false, currentText: '', activeParagraphIndex: null });
  }

  private playStudioClip(
    url: string,
    playbackRate: number,
    token: number,
    onDone: () => void,
    onFallback: () => void
  ) {
    const audio = new Audio(url);
    audio.playbackRate = Math.min(1.25, Math.max(0.6, playbackRate));
    // Preserve natural boy voice pitch when slowing down or speeding up
    const pitchAudio = audio as HTMLAudioElement & {
      preservesPitch?: boolean;
      mozPreservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    pitchAudio.preservesPitch = true;
    pitchAudio.mozPreservesPitch = true;
    pitchAudio.webkitPreservesPitch = true;

    this.activeAudio = audio;

    audio.onended = () => {
      if (token !== this.playbackToken) return;
      this.activeAudio = null;
      onDone();
    };

    audio.onerror = () => {
      if (token !== this.playbackToken) return;
      this.activeAudio = null;
      onFallback();
    };

    audio.play().catch(() => {
      if (token !== this.playbackToken) return;
      this.activeAudio = null;
      onFallback();
    });
  }

  private splitIntoSoulfulClauses(text: string): Array<{ clause: string; pauseMs: number; pitch: number }> {
    const raw = text.match(/[^，。？！、；]+[，。？！、；]?/g) ?? [text];
    return raw
      .map((c) => c.trim())
      .filter(Boolean)
      .map((clause) => {
        const lastChar = clause[clause.length - 1];
        if (lastChar === '？' || lastChar === '?') {
          return { clause, pauseMs: 400, pitch: 1.15 };
        }
        if (lastChar === '！' || lastChar === '!') {
          return { clause, pauseMs: 360, pitch: 1.12 };
        }
        if (lastChar === '。' || lastChar === '.') {
          return { clause, pauseMs: 420, pitch: 1.06 };
        }
        if (lastChar === '，' || lastChar === ',' || lastChar === '；') {
          return { clause, pauseMs: 290, pitch: 1.09 };
        }
        if (lastChar === '、') {
          return { clause, pauseMs: 250, pitch: 1.1 };
        }
        return { clause, pauseMs: 300, pitch: 1.08 };
      });
  }

  private speakViaBrowserTTS(
    text: string,
    token: number,
    baseRate: number,
    useSoulful: boolean,
    paragraphIndex: number | null,
    onEnd?: () => void
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.emit({ isSpeaking: false, currentText: '', activeParagraphIndex: null });
      onEnd?.();
      return;
    }

    const runSpeech = () => {
      if (token !== this.playbackToken) return;
      const voice = this.resolveBrowserVoice();
      const clauses = useSoulful
        ? this.splitIntoSoulfulClauses(text)
        : [{ clause: text, pauseMs: 0, pitch: 1.08 }];

      const speakIndex = (idx: number) => {
        if (token !== this.playbackToken) return;
        if (idx >= clauses.length) {
          if (paragraphIndex === null) {
            this.emit({ isSpeaking: false, currentText: '', activeParagraphIndex: null });
          }
          onEnd?.();
          return;
        }

        const item = clauses[idx];
        const utt = new SpeechSynthesisUtterance(item.clause);
        utt.lang = voice?.lang || 'zh-CN';
        if (voice) utt.voice = voice;
        utt.rate = Math.min(1.15, Math.max(0.55, baseRate * 0.88));
        utt.pitch = item.pitch;
        utt.volume = 1.0;

        utt.onstart = () => {
          if (token !== this.playbackToken) return;
          this.emit({ isSpeaking: true, currentText: item.clause, activeParagraphIndex: paragraphIndex });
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
    };

    this.ensureVoicesReady(runSpeech);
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
    const trimmed = text.trim();
    if (!trimmed || !this.isSupported()) return;

    this.stop();
    const token = ++this.playbackToken;
    const baseRate =
      options?.rateOverride ??
      (options?.slow ? Math.max(0.65, this.prefs.rate - 0.2) : this.prefs.rate);
    const useSoulful = options?.soulfulOverride ?? this.prefs.soulfulMode;

    this.emit({ isSpeaking: true, currentText: trimmed, activeParagraphIndex: null });

    // 1. Prefer generated Soulful Boy Voice Actor MP3 whenever selected (default)
    if (this.isUsingStudioBoyVoice()) {
      const studioUrl = this.getStudioAudioUrl(trimmed);
      if (studioUrl) {
        this.playStudioClip(
          studioUrl,
          baseRate,
          token,
          () => {
            this.emit({ isSpeaking: false, currentText: '', activeParagraphIndex: null });
            options?.onEnd?.();
          },
          () => {
            this.speakViaBrowserTTS(trimmed, token, baseRate, useSoulful, null, options?.onEnd);
          }
        );
        return;
      }
    }

    // 2. Fallback to Browser Web Speech API
    this.speakViaBrowserTTS(trimmed, token, baseRate, useSoulful, null, options?.onEnd);
  }

  /**
   * Narrates an entire multi-paragraph story with live paragraph highlight sync.
   */
  public speakStory(paragraphs: string[], onComplete?: () => void, options?: { slow?: boolean }) {
    if (!paragraphs.length || !this.isSupported()) return;

    this.stop();
    const token = ++this.playbackToken;
    const baseRate = options?.slow
      ? Math.max(0.65, this.prefs.rate - 0.2)
      : this.prefs.rate;
    const useSoulful = this.prefs.soulfulMode;
    const pauseBetweenParagraphs = useSoulful ? 420 : 180;

    const speakParagraph = (pIdx: number) => {
      if (token !== this.playbackToken) return;
      if (pIdx >= paragraphs.length) {
        this.emit({ isSpeaking: false, currentText: '', activeParagraphIndex: null });
        onComplete?.();
        return;
      }

      const pText = paragraphs[pIdx].trim();
      this.emit({ isSpeaking: true, currentText: pText, activeParagraphIndex: pIdx });

      const nextParagraph = () => {
        if (token !== this.playbackToken) return;
        this.pauseTimer = setTimeout(() => speakParagraph(pIdx + 1), pauseBetweenParagraphs);
      };

      if (this.isUsingStudioBoyVoice()) {
        const studioUrl = this.getStudioAudioUrl(pText);
        if (studioUrl) {
          this.playStudioClip(studioUrl, baseRate, token, nextParagraph, () => {
            this.speakViaBrowserTTS(pText, token, baseRate, useSoulful, pIdx, nextParagraph);
          });
          return;
        }
      }

      this.speakViaBrowserTTS(pText, token, baseRate, useSoulful, pIdx, nextParagraph);
    };

    speakParagraph(0);
  }
}

export const speechEngine = new ExpressiveSpeechEngine();

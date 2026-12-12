import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import HanziWriter from 'hanzi-writer';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  Globe,
  Loader2,
  PenTool,
  Play,
  RotateCcw,
  Search,
  Snail,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useFullMandarinDictionary } from '../../utils/hskLexicon';
import { formatHskLabel, getHskBadgeClass } from '../../utils/hskMeta';
import { speechEngine } from '../../utils/speechEngine';
import { TonePinyin } from './TonePinyin';

export type QuickToolTab = 'dictionary' | 'hanzi';

interface QuickLookupDrawerProps {
  open: boolean;
  initialTab: QuickToolTab;
  initialQuery?: string;
  initialHanzi?: string;
  onClose: () => void;
}

const CJK_RE = /[\u4e00-\u9fff]/g;

function extractHanziChars(input: string): string[] {
  const matches = input.match(CJK_RE) ?? [];
  return Array.from(new Set(matches));
}

function normalizeQuery(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

export const QuickLookupDrawer: React.FC<QuickLookupDrawerProps> = ({
  open,
  initialTab,
  initialQuery = '',
  initialHanzi = '',
  onClose,
}) => {
  const { state, toggleLearnedWord, markCharMastered } = useApp();
  const [tab, setTab] = useState<QuickToolTab>(initialTab);
  const [query, setQuery] = useState(initialQuery);
  const [hanziInput, setHanziInput] = useState(initialHanzi || '学');
  const [activeChar, setActiveChar] = useState(() => extractHanziChars(initialHanzi)[0] || '学');
  const [writeMode, setWriteMode] = useState<'watch' | 'trace' | 'quiz'>('watch');
  const [writeStatus, setWriteStatus] = useState('Watch the stroke-order tutorial, then trace or quiz!');
  const [mistakes, setMistakes] = useState(0);
  const [writerError, setWriterError] = useState(false);
  const [liveTranslation, setLiveTranslation] = useState<{
    source: string;
    translated: string;
    direction: 'zh-en' | 'en-zh';
  } | null>(null);
  const [translating, setTranslating] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriter | null>(null);

  const { entries: allWords, loading } = useFullMandarinDictionary(open);

  // Sync incoming props when drawer opens
  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    if (initialQuery) setQuery(initialQuery);
    if (initialHanzi) {
      setHanziInput(initialHanzi);
      const first = extractHanziChars(initialHanzi)[0];
      if (first) setActiveChar(first);
    }
  }, [open, initialTab, initialQuery, initialHanzi]);

  // Dictionary search across all 10,898+ words (Hanzi, Traditional, Pinyin, toneless Pinyin, English)
  const dictResults = useMemo(() => {
    const raw = query.trim();
    if (!raw) return allWords.slice(0, 12);
    const qLower = raw.toLowerCase();
    const qNorm = normalizeQuery(raw);

    const exact: typeof allWords = [];
    const prefix: typeof allWords = [];
    const contains: typeof allWords = [];

    for (const w of allWords) {
      if (w.hanzi === raw || w.traditional === raw || w.pinyinPlain === qNorm) {
        exact.push(w);
      } else if (
        w.hanzi.startsWith(raw) ||
        (w.traditional && w.traditional.startsWith(raw)) ||
        w.pinyinPlain.startsWith(qNorm) ||
        w.meaning.toLowerCase().startsWith(qLower)
      ) {
        prefix.push(w);
      } else if (
        w.hanzi.includes(raw) ||
        (w.traditional && w.traditional.includes(raw)) ||
        w.pinyinPlain.includes(qNorm) ||
        w.pinyin.toLowerCase().includes(qLower) ||
        w.meaning.toLowerCase().includes(qLower)
      ) {
        contains.push(w);
      }
      if (exact.length + prefix.length + contains.length >= 60) break;
    }

    return [...exact, ...prefix, ...contains].slice(0, 30);
  }, [allWords, query]);

  // Character-by-character breakdown fallback when user types Hanzi not found as a single entry
  const charBreakdown = useMemo(() => {
    const chars = extractHanziChars(query);
    if (chars.length === 0) return [];
    return chars.map((ch) => {
      const entry = allWords.find((w) => w.hanzi === ch);
      return { char: ch, entry };
    });
  }, [query, allWords]);

  // Automatic Live Translation fallback for ANY word, slang, or full sentence not matched exactly in 108k+ dictionary
  useEffect(() => {
    const trimmed = query.trim();
    if (!open || tab !== 'dictionary' || !trimmed || loading) {
      setLiveTranslation(null);
      setTranslating(false);
      return;
    }

    const qNorm = normalizeQuery(trimmed);
    const hasExactLocal = dictResults.some(
      (w) =>
        w.hanzi === trimmed ||
        w.traditional === trimmed ||
        w.pinyinPlain === qNorm ||
        w.meaning.toLowerCase() === trimmed.toLowerCase()
    );

    // Trigger live translation automatically when there's no exact local match or for multi-char phrases/sentences
    if (hasExactLocal && trimmed.length <= 4) {
      setLiveTranslation(null);
      setTranslating(false);
      return;
    }

    const isChinese = /[\u4e00-\u9fff]/.test(trimmed);
    const langpair = isChinese ? 'zh-CN|en' : 'en|zh-CN';
    let cancelled = false;

    const timer = setTimeout(() => {
      setTranslating(true);
      fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=${encodeURIComponent(langpair)}`
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (cancelled) return;
          const translatedText = data?.responseData?.translatedText?.trim();
          if (
            translatedText &&
            translatedText.toLowerCase() !== trimmed.toLowerCase() &&
            !translatedText.toUpperCase().includes('MYMEMORY WARNING')
          ) {
            setLiveTranslation({
              source: trimmed,
              translated: translatedText,
              direction: isChinese ? 'zh-en' : 'en-zh',
            });
          } else {
            setLiveTranslation(null);
          }
          setTranslating(false);
        })
        .catch(() => {
          if (!cancelled) {
            setLiveTranslation(null);
            setTranslating(false);
          }
        });
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, tab, query, dictResults, loading]);

  // Lookup info for the currently selected Hanzi in the Writing Tutorial tab
  const activeCharEntry = useMemo(
    () => allWords.find((w) => w.hanzi === activeChar),
    [allWords, activeChar]
  );

  const typedHanziList = useMemo(() => extractHanziChars(hanziInput), [hanziInput]);

  const startWriterMode = (writer: HanziWriter, mode: 'watch' | 'trace' | 'quiz', ch: string) => {
    setMistakes(0);
    if (mode === 'watch') {
      setWriteStatus('Watching stroke-order tutorial animation...');
      writer.showOutline();
      writer.showCharacter();
      writer.animateCharacter({
        onComplete: () => setWriteStatus('Tutorial finished! Replay or switch to Guided Trace.'),
      });
    } else if (mode === 'trace') {
      setWriteStatus('Guided Trace: Draw over the outline — hints appear after 2 misses.');
      writer.showOutline();
      writer.hideCharacter();
      writer.quiz({
        showHintAfterMisses: 2,
        highlightOnComplete: true,
        onMistake: (d) => {
          setMistakes(d.totalMistakes);
          setWriteStatus('Follow the stroke direction carefully!');
        },
        onCorrectStroke: (d) => {
          setWriteStatus(
            d.strokesRemaining > 0
              ? `Great stroke! ${d.strokesRemaining} left.`
              : 'Perfect final stroke!'
          );
        },
        onComplete: (summary) => {
          setWriteStatus(`Guided Trace complete (${summary.totalMistakes} mistakes)!`);
          speechEngine.speak(ch);
        },
      });
    } else {
      setWriteStatus('Freehand Quiz: Write from memory to earn a ★ mastery star!');
      writer.hideOutline();
      writer.hideCharacter();
      writer.quiz({
        showHintAfterMisses: 3,
        highlightOnComplete: true,
        onMistake: (d) => {
          setMistakes(d.totalMistakes);
          setWriteStatus('Check stroke order — hint flashes after 3 misses.');
        },
        onCorrectStroke: (d) => {
          setWriteStatus(`Nice! ${d.strokesRemaining} stroke(s) remaining.`);
        },
        onComplete: (summary) => {
          markCharMastered(ch);
          setWriteStatus(`★ Mastered "${ch}" (${summary.totalMistakes} mistakes)!`);
          speechEngine.speak(ch);
        },
      });
    }
  };

  // Mount HanziWriter when on the Hanzi Tutorial tab
  useEffect(() => {
    if (!open || tab !== 'hanzi') return;
    const el = canvasRef.current;
    if (!el || !activeChar) return;

    el.innerHTML = '';
    setWriterError(false);

    const strokeColor = state.darkMode ? '#F5F2EB' : '#1C1917';
    const outlineColor = state.darkMode ? '#3A3A48' : '#DDD6CA';

    try {
      const writer = HanziWriter.create(el, activeChar, {
        width: 240,
        height: 240,
        padding: 16,
        showOutline: writeMode !== 'quiz',
        showCharacter: writeMode === 'watch',
        strokeAnimationSpeed: 1.05,
        delayBetweenStrokes: 260,
        strokeColor,
        radicalColor: '#D6453A',
        outlineColor,
        drawingColor: '#2A7B6F',
        drawingWidth: 15,
        highlightColor: '#D99B26',
        onLoadCharDataError: () => {
          setWriterError(true);
          setWriteStatus(`Stroke data isn't available for "${activeChar}". Try another Chinese character.`);
        },
      });
      writerRef.current = writer;
      startWriterMode(writer, writeMode, activeChar);

      return () => {
        try {
          writer.cancelQuiz();
        } catch {
          // ignore
        }
        el.innerHTML = '';
      };
    } catch {
      setWriterError(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab, activeChar, writeMode, state.darkMode]);

  const jumpToWrite = (hanzi: string) => {
    setHanziInput(hanzi);
    const first = extractHanziChars(hanzi)[0];
    if (first) setActiveChar(first);
    setWriteMode('watch');
    setTab('hanzi');
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
          {/* Backdrop click */}
          <div className="flex-1" onClick={onClose} />

          {/* Slide-over Studio Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="w-full max-w-xl h-full bg-[#FAF7F2] dark:bg-[#141418] border-l border-[#E7E2D8] dark:border-[#2A2A34] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 bg-white dark:bg-[#1E1E24] border-b border-[#E7E2D8] dark:border-[#2A2A34] flex items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl bg-[#EFEAE1] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38]">
                <button
                  type="button"
                  onClick={() => setTab('dictionary')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    tab === 'dictionary'
                      ? 'bg-white dark:bg-[#2B2B35] text-[#D6453A] dark:text-[#F87171] shadow-xs'
                      : 'text-[#57534E] dark:text-[#A8A29E]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Dictionary <span className="font-hanzi opacity-80">词典</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('hanzi')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    tab === 'hanzi'
                      ? 'bg-white dark:bg-[#2B2B35] text-[#2A7B6F] dark:text-[#34D399] shadow-xs'
                      : 'text-[#57534E] dark:text-[#A8A29E]'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  Hanzi Guide <span className="font-hanzi opacity-80">写字教程</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close dictionary drawer"
                className="p-2 rounded-xl text-[#57534E] hover:bg-[#FAF7F2] dark:hover:bg-[#2A2A34] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* TAB 1: INSTANT DICTIONARY */}
            {tab === 'dictionary' ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="p-4 bg-white/80 dark:bg-[#1E1E24]/80 border-b border-[#E7E2D8] dark:border-[#2A2A34] space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoFocus
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Type any Hanzi (你好), Pinyin (nihao), or English..."
                      className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] text-sm text-[#1C1917] dark:text-[#F5F2EB] placeholder:text-[#A8A29E] focus:outline-none focus:ring-2 focus:ring-[#D6453A]/35"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#D6453A] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    <span>108,000+ words (HSK 3.0 + CC-CEDICT) + Live Auto-Translate</span>
                    {query.trim() && (
                      <span className="tabular-nums text-[#2A7B6F] dark:text-[#34D399]">
                        {dictResults.length} matches
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {loading ? (
                    <div className="py-12 text-center space-y-2">
                      <Loader2 className="w-6 h-6 animate-spin text-[#2A7B6F] mx-auto" />
                      <p className="text-xs font-bold text-[#57534E] dark:text-[#A8A29E]">
                        Loading Mandarin Dictionary...
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Live Auto-Translation Card (for any word, slang, or sentence outside HSK/CC-CEDICT) */}
                      {(translating || liveTranslation) && (
                        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#EEF7F5] via-white to-[#FFF6EE] dark:from-[#1B2725] dark:via-[#1E1E24] dark:to-[#27201C] border border-[#2A7B6F]/35 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
                              <Globe className="w-3.5 h-3.5" />
                              Live Auto-Translation
                            </span>
                            {translating && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2A7B6F]" />
                            )}
                          </div>

                          {liveTranslation && (
                            <>
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p
                                    className={`font-bold text-[#1C1917] dark:text-[#F5F2EB] ${
                                      liveTranslation.direction === 'en-zh'
                                        ? 'font-hanzi text-2xl'
                                        : 'text-base'
                                    }`}
                                  >
                                    {liveTranslation.translated}
                                  </p>
                                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                                    {liveTranslation.direction === 'zh-en'
                                      ? `Translated from “${liveTranslation.source}”`
                                      : `Mandarin for “${liveTranslation.source}”`}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    speechEngine.speak(
                                      liveTranslation.direction === 'zh-en'
                                        ? liveTranslation.source
                                        : liveTranslation.translated
                                    )
                                  }
                                  title="Listen in Mandarin"
                                  className="p-2 rounded-xl bg-white dark:bg-[#141418] text-[#D6453A] hover:bg-[#D6453A] hover:text-white transition-colors cursor-pointer shrink-0"
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>
                              </div>

                              {/[\u4e00-\u9fff]/.test(
                                liveTranslation.direction === 'zh-en'
                                  ? liveTranslation.source
                                  : liveTranslation.translated
                              ) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    jumpToWrite(
                                      liveTranslation.direction === 'zh-en'
                                        ? liveTranslation.source
                                        : liveTranslation.translated
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2A7B6F]/12 hover:bg-[#2A7B6F] text-[#2A7B6F] hover:text-white dark:text-[#34D399] dark:hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
                                >
                                  <PenTool className="w-3.5 h-3.5" />
                                  Stroke Tutorial
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}

                      {/* Character-by-character breakdown when user types Hanzi */}
                      {charBreakdown.length > 0 && dictResults.length === 0 && (
                        <div className="p-4 rounded-2xl bg-white dark:bg-[#1E1E24] border border-[#D99B26]/40 space-y-3">
                          <div className="text-xs font-extrabold text-[#B4780E] dark:text-[#FBBF24]">
                            Character Breakdown for “{query.trim()}”
                          </div>
                          <div className="space-y-2">
                            {charBreakdown.map(({ char, entry }) => (
                              <div
                                key={char}
                                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#141418]"
                              >
                                <div className="flex items-baseline gap-2.5 min-w-0">
                                  <span className="font-hanzi text-2xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                                    {char}
                                  </span>
                                  {entry ? (
                                    <>
                                      <TonePinyin pinyin={entry.pinyin} className="text-xs font-bold" />
                                      <span className="text-xs text-[#57534E] dark:text-[#A8A29E] truncate">
                                        {entry.meaning}
                                      </span>
                                    </>
                                  ) : (
                                    <span className="text-xs text-[#78716C]">
                                      Tap Write to see stroke tutorial
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => speechEngine.speak(char)}
                                    className="p-1.5 rounded-lg text-[#D6453A] hover:bg-[#D6453A]/10 cursor-pointer"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => jumpToWrite(char)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2A7B6F]/12 text-[#2A7B6F] dark:text-[#34D399] text-[11px] font-bold cursor-pointer"
                                  >
                                    <PenTool className="w-3 h-3" /> Write
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {dictResults.length === 0 && charBreakdown.length === 0 && (
                        <div className="py-12 text-center">
                          <p className="font-bold text-sm text-[#1C1917] dark:text-[#F5F2EB]">
                            No dictionary entry found for “{query}”
                          </p>
                          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">
                            Try typing simplified Hanzi, toneless Pinyin (like <code className="font-mono">xie</code>), or an English keyword.
                          </p>
                        </div>
                      )}

                      {dictResults.map((word) => {
                        const learned = state.learnedWordIds.includes(word.id);
                        return (
                          <div
                            key={word.id}
                            className="p-4 rounded-2xl bg-white dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-baseline gap-2">
                                  <span className="font-hanzi text-2xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                                    {word.hanzi}
                                  </span>
                                  {word.traditional && word.traditional !== word.hanzi && (
                                    <span className="font-hanzi text-xs text-[#78716C]">
                                      ({word.traditional})
                                    </span>
                                  )}
                                  <TonePinyin pinyin={word.pinyin} className="text-sm font-bold" />
                                  {word.hskLevel ? (
                                    <span
                                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${getHskBadgeClass(
                                        word.hskLevel
                                      )}`}
                                    >
                                      {formatHskLabel(word.hskLevel)}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFEAE1] dark:bg-[#2A2A34] text-[#57534E] dark:text-[#A8A29E]">
                                      Dictionary
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EB] mt-1">
                                  {word.meaning}
                                </p>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => speechEngine.speak(word.hanzi)}
                                  title="Listen"
                                  className="p-2 rounded-xl bg-[#FAF7F2] dark:bg-[#141418] text-[#D6453A] hover:bg-[#D6453A] hover:text-white transition-colors cursor-pointer"
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => speechEngine.speak(word.hanzi, { slow: true })}
                                  title="Slow"
                                  className="p-2 rounded-xl bg-[#FAF7F2] dark:bg-[#141418] text-[#2A7B6F] hover:bg-[#2A7B6F] hover:text-white transition-colors cursor-pointer"
                                >
                                  <Snail className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {word.example?.hanzi && (
                              <div className="p-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#141418] text-xs flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-hanzi font-medium text-[#1C1917] dark:text-[#F5F2EB]">
                                    {word.example.hanzi}
                                  </p>
                                  <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                                    {word.example.english}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => speechEngine.speak(word.example!.hanzi)}
                                  className="p-1 text-[#2A7B6F] cursor-pointer shrink-0"
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => jumpToWrite(word.hanzi)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2A7B6F]/12 hover:bg-[#2A7B6F] text-[#2A7B6F] hover:text-white dark:text-[#34D399] dark:hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
                              >
                                <PenTool className="w-3.5 h-3.5" />
                                Stroke Tutorial ({word.hanzi})
                              </button>

                              <button
                                type="button"
                                onClick={() => toggleLearnedWord(word.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                                  learned
                                    ? 'bg-[#2A7B6F] text-white'
                                    : 'border border-[#E7E2D8] dark:border-[#2E2E38] text-[#57534E] dark:text-[#A8A29E] hover:border-[#2A7B6F]'
                                }`}
                              >
                                {learned ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3" /> Learned
                                  </>
                                ) : (
                                  <>
                                    <Check className="w-3 h-3" /> Save
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
              </div>
            ) : (
              /* TAB 2: ANY-HANZI LEARNING & STROKE TUTORIAL */
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
                    Type Any Chinese Character or Word
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={hanziInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        setHanziInput(val);
                        const chars = extractHanziChars(val);
                        if (chars.length > 0 && !chars.includes(activeChar)) {
                          setActiveChar(chars[0]);
                        }
                      }}
                      placeholder="Type any Hanzi e.g. 梦想, 龙, 谢谢..."
                      className="flex-1 px-4 py-2.5 rounded-2xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] font-hanzi text-base font-bold text-[#1C1917] dark:text-[#F5F2EB] focus:outline-none focus:ring-2 focus:ring-[#2A7B6F]/40"
                    />
                    <button
                      type="button"
                      onClick={() => speechEngine.speak(activeChar)}
                      className="px-3.5 py-2.5 rounded-2xl bg-[#D6453A]/12 hover:bg-[#D6453A] text-[#D6453A] hover:text-white font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" /> Hear
                    </button>
                  </div>

                  {/* Multi-character picker chips */}
                  {typedHanziList.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {typedHanziList.map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setActiveChar(ch)}
                          className={`px-3 py-1.5 rounded-xl font-hanzi text-lg font-bold border transition-all cursor-pointer ${
                            activeChar === ch
                              ? 'border-[#D6453A] bg-[#D6453A] text-white shadow-xs'
                              : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-[#1C1917] dark:text-[#F5F2EB]'
                          }`}
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Auto-looked-up info card */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] flex items-center justify-center font-hanzi text-3xl font-bold text-[#1C1917] dark:text-[#F5F2EB] shrink-0">
                      {activeChar}
                    </div>
                    <div className="min-w-0">
                      {activeCharEntry ? (
                        <>
                          <div className="flex items-center gap-2">
                            <TonePinyin pinyin={activeCharEntry.pinyin} className="text-base font-bold" />
                            {activeCharEntry.hskLevel ? (
                              <span
                                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${getHskBadgeClass(
                                  activeCharEntry.hskLevel
                                )}`}
                              >
                                {formatHskLabel(activeCharEntry.hskLevel)}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFEAE1] dark:bg-[#2A2A34] text-[#57534E] dark:text-[#A8A29E]">
                                Dictionary
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] truncate mt-0.5">
                            {activeCharEntry.meaning}
                          </p>
                        </>
                      ) : (
                        <p className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E]">
                          Interactive stroke-order tutorial for “{activeChar}”
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3-Mode Selector */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#EFEAE1] dark:bg-[#1E1E24]">
                  {(
                    [
                      { id: 'watch', label: 'Tutorial', icon: Eye },
                      { id: 'trace', label: 'Guided Trace', icon: PenTool },
                      { id: 'quiz', label: 'Freehand', icon: Award },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setWriteMode(m.id)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          writeMode === m.id
                            ? 'bg-white dark:bg-[#2B2B35] text-[#D6453A] dark:text-[#F87171] shadow-xs'
                            : 'text-[#57534E] dark:text-[#A8A29E]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Tian Zi Ge Canvas */}
                <div className="flex flex-col items-center space-y-3">
                  <div className="relative w-[240px] h-[240px] rounded-2xl bg-white dark:bg-[#1E1E24] border-2 border-[#D6453A]/55 shadow-inner overflow-hidden touch-none select-none">
                    <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 240 240">
                      <line x1="0" y1="0" x2="240" y2="240" stroke="#D6453A" strokeOpacity="0.16" strokeDasharray="4 5" strokeWidth="1" />
                      <line x1="240" y1="0" x2="0" y2="240" stroke="#D6453A" strokeOpacity="0.16" strokeDasharray="4 5" strokeWidth="1" />
                      <line x1="120" y1="0" x2="120" y2="240" stroke="#D6453A" strokeOpacity="0.38" strokeDasharray="6 4" strokeWidth="1.25" />
                      <line x1="0" y1="120" x2="240" y2="120" stroke="#D6453A" strokeOpacity="0.38" strokeDasharray="6 4" strokeWidth="1.25" />
                    </svg>
                    <div ref={canvasRef} className="relative z-10 w-[240px] h-[240px]" />
                  </div>

                  <p className="text-xs font-bold text-center text-[#57534E] dark:text-[#A8A29E]">
                    {writeStatus}
                  </p>

                  {!writerError && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (writerRef.current) {
                            startWriterMode(writerRef.current, writeMode, activeChar);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D6453A] hover:bg-[#B7352B] text-white text-xs font-bold cursor-pointer"
                      >
                        {writeMode === 'watch' ? (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" /> Replay Tutorial
                          </>
                        ) : (
                          <>
                            <RotateCcw className="w-3.5 h-3.5" /> Reset ({mistakes} misses)
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};

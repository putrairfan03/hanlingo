import React, { useEffect, useMemo, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import {
  Award,
  Eye,
  PenTool,
  Play,
  Repeat,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MUST_WRITE_CHARACTERS } from '../data/vocabulary';
import { MustWriteChar } from '../types/mandarin';
import { speechEngine } from '../utils/speechEngine';
import { formatHskLabel, getHskBadgeClass } from '../utils/hskMeta';
import { useOfficialHskLexicon } from '../utils/hskLexicon';
import { TonePinyin } from '../components/common/TonePinyin';

type WritingMode = 'watch' | 'trace' | 'quiz';

export const WritingStudioView: React.FC = () => {
  const { state, markCharMastered } = useApp();

  const visibleChars = useMemo(
    () =>
      MUST_WRITE_CHARACTERS.filter((c) =>
        state.hskFilter === 'all' ? true : c.hskLevel === state.hskFilter
      ),
    [state.hskFilter]
  );

  const [selectedChar, setSelectedChar] = useState<MustWriteChar>(
    () => visibleChars[0] ?? MUST_WRITE_CHARACTERS[0]
  );
  const [customInput, setCustomInput] = useState('');
  const [customChars, setCustomChars] = useState<string[]>([]);
  const [isCustomChar, setIsCustomChar] = useState(false);
  const { words: lexiconWords } = useOfficialHskLexicon(customInput.trim().length > 0 || isCustomChar);
  const [mode, setMode] = useState<WritingMode>('watch');
  const [mistakes, setMistakes] = useState(0);
  const [strokeProgress, setStrokeProgress] = useState<{ done: number; total: number } | null>(null);
  const [statusMessage, setStatusMessage] = useState('Watch the stroke order, then trace or quiz!');
  const [quizCompleted, setQuizCompleted] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriter | null>(null);

  const selectAnyChar = (ch: string) => {
    const preset = MUST_WRITE_CHARACTERS.find((c) => c.char === ch);
    if (preset) {
      setIsCustomChar(false);
      setSelectedChar(preset);
      return;
    }
    const dictHit = lexiconWords.find((w) => w.hanzi === ch);
    setIsCustomChar(true);
    setSelectedChar({
      char: ch,
      pinyin: dictHit?.pinyin ?? '',
      meaning: dictHit?.meaning ?? 'Custom character stroke tutorial',
      hskLevel: dictHit?.hskLevel ?? 1,
      radicalHint: 'Custom typed Hanzi · Watch stroke animation or trace over the Tian Zi Ge grid',
    });
  };

  // Keep selectedChar valid if HSK filter changes (unless user typed a custom Hanzi)
  useEffect(() => {
    if (isCustomChar) return;
    if (!visibleChars.some((c) => c.char === selectedChar.char) && visibleChars[0]) {
      setSelectedChar(visibleChars[0]);
    }
  }, [visibleChars, selectedChar.char, isCustomChar]);

  const startMode = (writer: HanziWriter, targetMode: WritingMode, charStr: string) => {
    setMistakes(0);
    setQuizCompleted(false);
    setStrokeProgress(null);

    if (targetMode === 'watch') {
      setStatusMessage('Watching authentic stroke-order animation...');
      writer.showOutline();
      writer.showCharacter();
      writer.animateCharacter({
        onComplete: () => {
          setStatusMessage('Animation finished! Click Replay or switch to Guided Trace.');
        },
      });
    } else if (targetMode === 'trace') {
      setStatusMessage('Guided Trace: Draw directly over the outline — hints appear after 2 misses.');
      writer.showOutline();
      writer.hideCharacter();
      writer.quiz({
        showHintAfterMisses: 2,
        highlightOnComplete: true,
        onMistake: (strokeData) => {
          setMistakes(strokeData.totalMistakes);
          setStatusMessage('Almost! Follow the stroke direction carefully.');
        },
        onCorrectStroke: (strokeData) => {
          setStrokeProgress({
            done: strokeData.strokeNum + 1,
            total: strokeData.strokeNum + 1 + strokeData.strokesRemaining,
          });
          setStatusMessage(
            strokeData.strokesRemaining > 0
              ? `Great stroke! ${strokeData.strokesRemaining} left.`
              : 'Perfect final stroke!'
          );
        },
        onComplete: (summary) => {
          setQuizCompleted(true);
          setStatusMessage(
            `Guided Trace complete with ${summary.totalMistakes} mistake${
              summary.totalMistakes === 1 ? '' : 's'
            }! Ready for Freehand Quiz?`
          );
          speechEngine.speak(charStr);
        },
      });
    } else {
      // Freehand Quiz: hides outline, tracks mistakes, awards mastery star ★
      setStatusMessage('Freehand Quiz: Outline hidden! Write from memory to earn a ★ star.');
      writer.hideOutline();
      writer.hideCharacter();
      writer.quiz({
        showHintAfterMisses: 3,
        highlightOnComplete: true,
        onMistake: (strokeData) => {
          setMistakes(strokeData.totalMistakes);
          setStatusMessage('Check stroke order & direction — hint flashes after 3 misses.');
        },
        onCorrectStroke: (strokeData) => {
          setStrokeProgress({
            done: strokeData.strokeNum + 1,
            total: strokeData.strokeNum + 1 + strokeData.strokesRemaining,
          });
          setStatusMessage(`Nice! ${strokeData.strokesRemaining} stroke(s) remaining.`);
        },
        onComplete: (summary) => {
          setQuizCompleted(true);
          markCharMastered(charStr);
          setStatusMessage(
            `★ Mastered "${charStr}" in Freehand Quiz (${summary.totalMistakes} mistakes)!`
          );
          speechEngine.speak(charStr);
        },
      });
    }
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    el.innerHTML = '';
    const strokeColor = state.darkMode ? '#F5F2EB' : '#1C1917';
    const outlineColor = state.darkMode ? '#3A3A48' : '#DDD6CA';

    const writer = HanziWriter.create(el, selectedChar.char, {
      width: 280,
      height: 280,
      padding: 18,
      showOutline: mode !== 'quiz',
      showCharacter: mode === 'watch',
      strokeAnimationSpeed: 1.05,
      delayBetweenStrokes: 260,
      strokeColor,
      radicalColor: '#D6453A',
      outlineColor,
      drawingColor: '#2A7B6F',
      drawingWidth: 16,
      highlightColor: '#D99B26',
    });

    writerRef.current = writer;
    startMode(writer, mode, selectedChar.char);

    return () => {
      try {
        writer.cancelQuiz();
      } catch {
        // ignore cleanup race
      }
      el.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedChar.char, mode, state.darkMode]);

  const handleReplay = () => {
    if (!writerRef.current) return;
    startMode(writerRef.current, mode, selectedChar.char);
  };

  const handleLoopAnimation = () => {
    if (!writerRef.current) return;
    setMode('watch');
    writerRef.current.loopCharacterAnimation();
    setStatusMessage('Looping stroke animation...');
  };

  const isMastered = state.writingMasteredChars.includes(selectedChar.char);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
            Official HSK 3.0 (Levels 1–9) Must-Write Characters
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB] mt-0.5">
            Hanzi Writing Studio <span className="font-display font-normal text-[#D6453A]">田字格</span>
          </h1>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] text-xs font-bold">
          <Star className="w-4 h-4 text-[#D99B26] fill-current" />
          <span>
            {state.writingMasteredChars.length} / {MUST_WRITE_CHARACTERS.length} Mastered
          </span>
        </div>
      </div>

      {/* Type Any Hanzi Tutorial Bar */}
      <div className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-4 sm:p-5 shadow-xs space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const matches = Array.from(new Set(customInput.match(/[\u4e00-\u9fff]/g) ?? []));
            if (matches.length > 0) {
              setCustomChars(matches);
              selectAnyChar(matches[0]);
              setMode('watch');
            }
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#2A7B6F] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={customInput}
              onChange={(e) => {
                const val = e.target.value;
                setCustomInput(val);
                const matches = Array.from(new Set(val.match(/[\u4e00-\u9fff]/g) ?? []));
                setCustomChars(matches);
                if (matches.length > 0) {
                  selectAnyChar(matches[0]);
                }
              }}
              placeholder="Type ANY Chinese character or word (e.g. 龙, 梦想, 咖啡) for a live stroke-order tutorial..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] font-hanzi text-sm text-[#1C1917] dark:text-[#F5F2EB] placeholder:font-sans placeholder:text-[#A8A29E] focus:outline-none focus:ring-2 focus:ring-[#2A7B6F]/35"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#2A7B6F] hover:bg-[#1F6056] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <PenTool className="w-3.5 h-3.5" /> Load Stroke Tutorial
          </button>
        </form>

        {customChars.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-[#57534E] dark:text-[#A8A29E] mr-1">
              Practice each character:
            </span>
            {customChars.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => selectAnyChar(ch)}
                className={`px-3 py-1 rounded-xl font-hanzi text-base font-bold border transition-all cursor-pointer ${
                  selectedChar.char === ch
                    ? 'border-[#D6453A] bg-[#D6453A] text-white'
                    : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] text-[#1C1917] dark:text-[#F5F2EB]'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Tian Zi Ge Studio */}
        <div className="lg:col-span-7 rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-6 sm:p-8 shadow-xs space-y-6">
          {/* Character Info Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EFEAE1] dark:border-[#2A2A34]">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] flex items-center justify-center font-hanzi text-3xl font-bold text-[#1C1917] dark:text-[#F5F2EB] relative">
                {selectedChar.char}
                {isMastered && (
                  <span
                    title="Mastered in Freehand Quiz"
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#D99B26] text-white flex items-center justify-center text-xs shadow"
                  >
                    ★
                  </span>
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <TonePinyin pinyin={selectedChar.pinyin} className="text-xl font-bold" />
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${getHskBadgeClass(
                      selectedChar.hskLevel
                    )}`}
                  >
                    {formatHskLabel(selectedChar.hskLevel)}
                  </span>
                </div>
                <div className="text-sm font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                  {selectedChar.meaning}
                </div>
                <div className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                  {selectedChar.radicalHint}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => speechEngine.speak(selectedChar.char)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D6453A]/10 hover:bg-[#D6453A] text-[#D6453A] hover:text-white dark:text-[#F87171] dark:hover:text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Volume2 className="w-4 h-4" /> Pronounce
            </button>
          </div>

          {/* 3-Mode Selector */}
          <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[#EFEAE1] dark:bg-[#141418]">
            {(
              [
                { id: 'watch', label: 'Watch Animation', icon: Eye },
                { id: 'trace', label: 'Guided Trace', icon: PenTool },
                { id: 'quiz', label: 'Freehand Quiz', icon: Award },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#262630] text-[#D6453A] dark:text-[#F87171] shadow-xs'
                      : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Traditional Tian Zi Ge (田字格) Canvas */}
          <div className="flex flex-col items-center">
            <div className="relative w-[280px] h-[280px] rounded-2xl bg-[#FAF7F2] dark:bg-[#141418] border-2 border-[#D6453A]/55 shadow-inner overflow-hidden touch-none select-none">
              {/* SVG 4-Quadrant Tian Zi Ge Grid */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 280 280"
                aria-hidden="true"
              >
                {/* Diagonals */}
                <line
                  x1="0"
                  y1="0"
                  x2="280"
                  y2="280"
                  stroke="#D6453A"
                  strokeOpacity="0.16"
                  strokeDasharray="4 5"
                  strokeWidth="1"
                />
                <line
                  x1="280"
                  y1="0"
                  x2="0"
                  y2="280"
                  stroke="#D6453A"
                  strokeOpacity="0.16"
                  strokeDasharray="4 5"
                  strokeWidth="1"
                />
                {/* Center Crosshairs (田) */}
                <line
                  x1="140"
                  y1="0"
                  x2="140"
                  y2="280"
                  stroke="#D6453A"
                  strokeOpacity="0.38"
                  strokeDasharray="6 4"
                  strokeWidth="1.25"
                />
                <line
                  x1="0"
                  y1="140"
                  x2="280"
                  y2="140"
                  stroke="#D6453A"
                  strokeOpacity="0.38"
                  strokeDasharray="6 4"
                  strokeWidth="1.25"
                />
              </svg>

              {/* HanziWriter Target Div */}
              <div ref={containerRef} className="relative z-10 w-[280px] h-[280px]" />
            </div>

            {/* Live Status & Metrics */}
            <div className="mt-4 text-center space-y-2 w-full">
              <p
                className={`text-xs font-bold ${
                  quizCompleted
                    ? 'text-[#2A7B6F] dark:text-[#34D399]'
                    : 'text-[#57534E] dark:text-[#A8A29E]'
                }`}
              >
                {statusMessage}
              </p>

              {(mode === 'trace' || mode === 'quiz') && (
                <div className="flex items-center justify-center gap-4 text-xs font-bold tabular-nums">
                  {strokeProgress && (
                    <span className="text-[#2A7B6F] dark:text-[#34D399]">
                      Strokes: {strokeProgress.done}/{strokeProgress.total}
                    </span>
                  )}
                  <span className="text-[#D6453A] dark:text-[#F87171]">
                    Mistakes: {mistakes}
                  </span>
                  {quizCompleted && mode === 'quiz' && (
                    <span className="inline-flex items-center gap-1 text-[#D99B26]">
                      <Sparkles className="w-3.5 h-3.5" /> ★ Star Earned!
                    </span>
                  )}
                </div>
              )}

              {/* Action Controls */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D6453A] hover:bg-[#B7352B] text-white text-xs font-bold cursor-pointer"
                >
                  {mode === 'watch' ? (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" /> Replay Animation
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" /> Reset Canvas
                    </>
                  )}
                </button>

                {mode === 'watch' && (
                  <button
                    type="button"
                    onClick={handleLoopAnimation}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] text-xs font-bold text-[#1C1917] dark:text-[#F5F2EB] hover:border-[#2A7B6F] cursor-pointer"
                  >
                    <Repeat className="w-3.5 h-3.5" /> Loop
                  </button>
                )}

                {mode !== 'quiz' && (
                  <button
                    type="button"
                    onClick={() => setMode('quiz')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2A7B6F]/12 hover:bg-[#2A7B6F] text-[#2A7B6F] hover:text-white dark:text-[#34D399] dark:hover:text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5" /> Try Freehand Quiz
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Must-Write Character Picker */}
        <div className="lg:col-span-5 rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
              HSK 3.0 Must-Write Characters
            </h2>
            <span className="text-[11px] font-semibold text-[#57534E] dark:text-[#A8A29E]">
              {visibleChars.length} chars
            </span>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-2 max-h-[460px] overflow-y-auto pr-1">
            {visibleChars.map((item) => {
              const active = selectedChar.char === item.char;
              const mastered = state.writingMasteredChars.includes(item.char);
              return (
                <button
                  key={item.char}
                  type="button"
                  onClick={() => {
                    setIsCustomChar(false);
                    setSelectedChar(item);
                  }}
                  className={`relative p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                    active
                      ? 'border-[#D6453A] bg-[#D6453A]/10 shadow-xs'
                      : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] hover:border-[#2A7B6F]/60'
                  }`}
                >
                  {mastered && (
                    <span className="absolute top-1 right-1.5 text-[11px] text-[#D99B26]">★</span>
                  )}
                  <div className="font-hanzi text-2xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                    {item.char}
                  </div>
                  <div className="text-[10px] font-semibold text-[#57534E] dark:text-[#A8A29E] truncate">
                    {item.pinyin}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Sparkles, Volume2, X, ArrowRight, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VOCABULARY } from '../../data/vocabulary';
import { SENTENCE_PUZZLES } from '../../data/sentences';
import { speechEngine } from '../../utils/speechEngine';
import { TonePinyin } from './TonePinyin';

interface DailyMixModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Interactive 5-Step "Daily 5-Minute Mix" guided warm-up:
 * 2 quick vocabulary cards + 2 listening/meaning checks + 1 sentence builder prompt (+30 XP bonus).
 */
export const DailyMixModal: React.FC<DailyMixModalProps> = ({ open, onClose }) => {
  const { state, addXp, markWordLearned } = useApp();
  const [step, setStep] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [builtTiles, setBuiltTiles] = useState<string[]>([]);
  const [completed, setCompleted] = useState(false);

  const mixData = useMemo(() => {
    const pool = VOCABULARY.filter((w) =>
      state.hskFilter === 'all' ? true : w.hskLevel === state.hskFilter
    );
    const unlearned = pool.filter((w) => !state.learnedWordIds.includes(w.id));
    const source = unlearned.length >= 4 ? unlearned : pool;
    const shuffled = [...source].sort(() => Math.random() - 0.5);

    const flash1 = shuffled[0];
    const flash2 = shuffled[1];
    const quiz1 = shuffled[2];
    const quiz2 = shuffled[3];

    const makeOptions = (target: typeof quiz1) => {
      const others = pool
        .filter((w) => w.id !== target.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      return [target, ...others].sort(() => Math.random() - 0.5);
    };

    const puzzles = SENTENCE_PUZZLES.filter((p) =>
      state.hskFilter === 'all' ? true : p.hskLevel === state.hskFilter
    );
    const puzzle = puzzles[Math.floor(Math.random() * puzzles.length)] ?? SENTENCE_PUZZLES[0];
    const scrambledTiles = [...puzzle.tiles].sort(() => Math.random() - 0.5);

    return {
      flash1,
      flash2,
      quiz1,
      quiz1Options: makeOptions(quiz1),
      quiz2,
      quiz2Options: makeOptions(quiz2),
      puzzle,
      scrambledTiles,
    };
    // Re-seed whenever modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, state.hskFilter]);

  const resetAndClose = () => {
    setStep(0);
    setFlipped(false);
    setSelectedChoice(null);
    setBuiltTiles([]);
    setCompleted(false);
    onClose();
  };

  const advance = () => {
    setFlipped(false);
    setSelectedChoice(null);
    if (step < 4) {
      setStep((s) => s + 1);
    } else {
      addXp(30);
      setCompleted(true);
    }
  };

  if (!open) return null;

  const currentFlash = step === 0 ? mixData.flash1 : mixData.flash2;
  const currentQuiz = step === 2 ? mixData.quiz1 : mixData.quiz2;
  const currentOptions = step === 2 ? mixData.quiz1Options : mixData.quiz2Options;
  const isSentenceCorrect = builtTiles.join('') === mixData.puzzle.correctHanzi;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] shadow-2xl overflow-hidden"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFEAE1] dark:border-[#2A2A34]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D99B26]" />
              <span className="font-bold text-sm text-[#1C1917] dark:text-[#F5F2EB]">
                Daily 5-Minute Mix
              </span>
              {!completed && (
                <span className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E]">
                  · Step {step + 1} of 5
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={resetAndClose}
              className="p-1.5 rounded-lg text-[#57534E] hover:bg-[#FAF7F2] dark:hover:bg-[#2A2A34] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="h-1.5 w-full bg-[#EFEAE1] dark:bg-[#2A2A34]">
            <div
              className="h-full bg-[#2A7B6F] transition-all duration-300"
              style={{ width: `${completed ? 100 : ((step + 1) / 5) * 100}%` }}
            />
          </div>

          <div className="p-6">
            {completed ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-[#2A7B6F]/15 text-[#2A7B6F] dark:text-[#34D399] flex items-center justify-center">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h3 className="text-2xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
                  太棒了! Mix Complete!
                </h3>
                <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
                  You warmed up with flashcards, listening/meaning checks, and a real Mandarin sentence.
                </p>
                <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D99B26]/15 text-[#B4780E] dark:text-[#FBBF24] font-bold text-sm">
                  <Sparkles className="w-4 h-4" /> +30 Bonus XP Earned
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="px-6 py-2.5 rounded-xl bg-[#D6453A] hover:bg-[#B7352B] text-white font-bold text-sm cursor-pointer"
                  >
                    Back to Dashboard
                  </button>
                </div>
              </div>
            ) : step < 2 ? (
              /* Steps 1 & 2: Quick Flashcard */
              <div className="space-y-5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
                  Warm-Up Flashcard · HSK {currentFlash.hskLevel}
                </div>
                <div
                  onClick={() => setFlipped((f) => !f)}
                  className="rounded-2xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] p-8 text-center cursor-pointer hover:border-[#D6453A]/40 transition-colors"
                >
                  <div className="font-hanzi text-5xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                    {currentFlash.hanzi}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speechEngine.speak(currentFlash.hanzi);
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] text-xs font-semibold text-[#D6453A] dark:text-[#F87171] cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Listen
                  </button>

                  {flipped ? (
                    <div className="mt-5 pt-5 border-t border-[#E7E2D8] dark:border-[#2E2E38] space-y-1.5">
                      <TonePinyin pinyin={currentFlash.pinyin} className="text-lg font-bold" />
                      <div className="text-base font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                        {currentFlash.meaning}
                      </div>
                      <p className="text-xs font-hanzi text-[#57534E] dark:text-[#A8A29E] pt-1">
                        {currentFlash.example.hanzi} — {currentFlash.example.english}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-5 text-xs text-[#78716C] dark:text-[#A8A29E]">
                      Tap card to reveal Pinyin &amp; Meaning
                    </p>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      markWordLearned(currentFlash.id);
                      advance();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D6453A] hover:bg-[#B7352B] text-white font-bold text-sm cursor-pointer"
                  >
                    Next <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : step < 4 ? (
              /* Steps 3 & 4: Meaning & Listening Check */
              <div className="space-y-5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
                  {step === 2 ? 'Quick Meaning Check' : 'Quick Listening Check'}
                </div>

                <div className="rounded-2xl bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] p-6 text-center">
                  {step === 2 ? (
                    <div className="font-hanzi text-5xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                      {currentQuiz.hanzi}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => speechEngine.speak(currentQuiz.hanzi)}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#D6453A] text-white font-bold text-sm shadow-sm cursor-pointer"
                    >
                      <Volume2 className="w-5 h-5" /> Play Mandarin Audio
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {currentOptions.map((opt) => {
                    const isPicked = selectedChoice === opt.id;
                    const isCorrect = opt.id === currentQuiz.id;
                    let cls =
                      'border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#141418] hover:border-[#D6453A]/50';
                    if (selectedChoice) {
                      if (isCorrect)
                        cls =
                          'border-[#2A7B6F] bg-[#2A7B6F]/12 text-[#2A7B6F] dark:text-[#34D399]';
                      else if (isPicked)
                        cls = 'border-[#D6453A] bg-[#D6453A]/12 text-[#D6453A]';
                    }
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={Boolean(selectedChoice)}
                        onClick={() => {
                          setSelectedChoice(opt.id);
                          speechEngine.speak(currentQuiz.hanzi);
                        }}
                        className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${cls}`}
                      >
                        <div className="font-bold text-sm">
                          {step === 2 ? opt.meaning : opt.hanzi}
                        </div>
                        {step === 3 && (
                          <div className="text-xs opacity-80 mt-0.5">
                            <TonePinyin pinyin={opt.pinyin} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedChoice && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={advance}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2A7B6F] hover:bg-[#1F6056] text-white font-bold text-sm cursor-pointer"
                    >
                      Continue <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Step 5: Sentence Builder Finale */
              <div className="space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
                  Final Step · Build the Sentence
                </div>
                <p className="text-base font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                  “{mixData.puzzle.english}”
                </p>

                {/* Answer tray */}
                <div className="min-h-[56px] p-3 rounded-2xl border-2 border-dashed border-[#D6D3CD] dark:border-[#343440] bg-[#FAF7F2] dark:bg-[#141418] flex flex-wrap gap-2 items-center">
                  {builtTiles.length === 0 && (
                    <span className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                      Tap tiles below in order...
                    </span>
                  )}
                  {builtTiles.map((tile, idx) => (
                    <button
                      key={`${tile}-${idx}`}
                      type="button"
                      onClick={() => setBuiltTiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1E24] border border-[#D6453A]/40 font-hanzi font-semibold text-sm text-[#1C1917] dark:text-[#F5F2EB] shadow-xs cursor-pointer"
                    >
                      {tile}
                    </button>
                  ))}
                </div>

                {/* Available tiles */}
                <div className="flex flex-wrap gap-2">
                  {mixData.scrambledTiles.map((tile, idx) => {
                    const usedCount = builtTiles.filter((t) => t === tile).length;
                    const totalCount = mixData.scrambledTiles.filter((t) => t === tile).length;
                    const disabled = usedCount >= totalCount;
                    return (
                      <button
                        key={`${tile}-${idx}`}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          const next = [...builtTiles, tile];
                          setBuiltTiles(next);
                          if (next.join('') === mixData.puzzle.correctHanzi) {
                            speechEngine.speak(mixData.puzzle.correctHanzi);
                          }
                        }}
                        className={`px-3.5 py-2 rounded-xl border font-hanzi font-semibold text-sm transition-all cursor-pointer ${
                          disabled
                            ? 'opacity-30 border-dashed border-[#D6D3CD]'
                            : 'bg-white dark:bg-[#141418] border-[#E7E2D8] dark:border-[#2E2E38] hover:border-[#2A7B6F] text-[#1C1917] dark:text-[#F5F2EB]'
                        }`}
                      >
                        {tile}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setBuiltTiles([])}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#D6453A] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </button>
                  <button
                    type="button"
                    disabled={!isSentenceCorrect}
                    onClick={advance}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer ${
                      isSentenceCorrect
                        ? 'bg-[#2A7B6F] hover:bg-[#1F6056] text-white'
                        : 'bg-[#E7E2D8] dark:bg-[#2A2A34] text-[#78716C] cursor-not-allowed'
                    }`}
                  >
                    Finish &amp; Claim +30 XP <Sparkles className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

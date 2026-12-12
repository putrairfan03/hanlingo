import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  BookA,
  CheckCircle2,
  Flame,
  Headphones,
  RotateCcw,
  Sparkles,
  TextCursorInput,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VOCABULARY } from '../data/vocabulary';
import { FILL_BLANK_ITEMS } from '../data/sentences';
import { generateToneDistractors } from '../utils/toneParser';
import { speechEngine } from '../utils/speechEngine';
import { TonePinyin } from '../components/common/TonePinyin';
import { QuickLookupStrip } from '../components/common/QuickLookupStrip';

type QuizMode = 'meaning' | 'listening' | 'tone' | 'fillblank';

interface QuizQuestion {
  id: string;
  wordId?: string;
  promptMain: string;
  promptSub?: string;
  audioText: string;
  correctValue: string;
  options: Array<{ label: string; sub?: string; value: string }>;
  explanation: string;
}

const ROUND_SIZE = 10;

export const QuizView: React.FC = () => {
  const { state, markWordWeak, recordQuizResult } = useApp();
  const [mode, setMode] = useState<QuizMode | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);
  const [finished, setFinished] = useState(false);

  const filteredVocab = useMemo(
    () =>
      VOCABULARY.filter((w) =>
        state.hskFilter === 'all' ? true : w.hskLevel === state.hskFilter
      ),
    [state.hskFilter]
  );

  const startQuiz = (selectedMode: QuizMode) => {
    const pool = [...filteredVocab].sort(() => Math.random() - 0.5);
    const built: QuizQuestion[] = [];

    if (selectedMode === 'meaning') {
      const slice = pool.slice(0, ROUND_SIZE);
      for (const word of slice) {
        const distractors = pool
          .filter((w) => w.id !== word.id)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        const options = [word, ...distractors]
          .sort(() => Math.random() - 0.5)
          .map((w) => ({ label: w.meaning, value: w.id }));
        built.push({
          id: `m-${word.id}`,
          wordId: word.id,
          promptMain: word.hanzi,
          promptSub: `HSK ${word.hskLevel} · ${word.partOfSpeech}`,
          audioText: word.hanzi,
          correctValue: word.id,
          options,
          explanation: `${word.hanzi} (${word.pinyin}) means "${word.meaning}".`,
        });
      }
    } else if (selectedMode === 'listening') {
      const slice = pool.slice(0, ROUND_SIZE);
      for (const word of slice) {
        const distractors = pool
          .filter((w) => w.id !== word.id)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        const options = [word, ...distractors]
          .sort(() => Math.random() - 0.5)
          .map((w) => ({ label: w.hanzi, sub: w.pinyin, value: w.id }));
        built.push({
          id: `l-${word.id}`,
          wordId: word.id,
          promptMain: 'Listen carefully and choose the matching word',
          audioText: word.hanzi,
          correctValue: word.id,
          options,
          explanation: `${word.hanzi} (${word.pinyin}) — ${word.meaning}`,
        });
      }
      if (built[0]) {
        setTimeout(() => speechEngine.speak(built[0].audioText), 180);
      }
    } else if (selectedMode === 'tone') {
      // Pick words that actually have tone marks (not pure neutral particles)
      const toneWords = pool.filter((w) => w.pinyin !== w.pinyinPlain).slice(0, ROUND_SIZE);
      for (const word of toneWords) {
        const distractors = generateToneDistractors(word.pinyin);
        const allPinyins = [word.pinyin, ...distractors].sort(() => Math.random() - 0.5);
        built.push({
          id: `t-${word.id}`,
          wordId: word.id,
          promptMain: word.hanzi,
          promptSub: `Toneless: ${word.pinyinPlain} · "${word.meaning}"`,
          audioText: word.hanzi,
          correctValue: word.pinyin,
          options: allPinyins.map((py) => ({ label: py, value: py })),
          explanation: `Correct tones for ${word.hanzi}: ${word.pinyin}`,
        });
      }
    } else {
      // Fill-in-the-blank
      const fbPool = FILL_BLANK_ITEMS.filter((item) =>
        state.hskFilter === 'all' ? true : item.hskLevel === state.hskFilter
      );
      const source = fbPool.length > 0 ? fbPool : FILL_BLANK_ITEMS;
      const slice = [...source].sort(() => Math.random() - 0.5).slice(0, ROUND_SIZE);
      for (const item of slice) {
        const opts = [...item.options]
          .sort(() => Math.random() - 0.5)
          .map((opt) => ({ label: opt, value: opt }));
        const fullSentence = `${item.before}${item.answer}${item.after}`;
        built.push({
          id: item.id,
          promptMain: `${item.before} ____ ${item.after}`,
          promptSub: item.english,
          audioText: fullSentence,
          correctValue: item.answer,
          options: opts,
          explanation: `${fullSentence} (${item.pinyin})`,
        });
      }
    }

    setMode(selectedMode);
    setQuestions(built);
    setQIndex(0);
    setPicked(null);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setEarnedXp(0);
    setFinished(false);
  };

  const currentQ = questions[qIndex];

  const handleSelectOption = (val: string) => {
    if (!currentQ || picked !== null) return;
    setPicked(val);
    const correct = val === currentQ.correctValue;

    if (correct) {
      const nextCombo = combo + 1;
      const multiplier = nextCombo >= 6 ? 2 : nextCombo >= 3 ? 1.5 : 1;
      const gain = Math.round(10 * multiplier);
      setScore((s) => s + 1);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setEarnedXp((x) => x + gain);
    } else {
      setCombo(0);
      if (currentQ.wordId) {
        markWordWeak(currentQ.wordId);
      }
    }

    // Play audio confirmation
    speechEngine.speak(currentQ.audioText);
  };

  const handleNext = () => {
    if (!mode) return;
    if (qIndex + 1 >= questions.length) {
      recordQuizResult({
        mode,
        score,
        total: questions.length,
        xpEarned: earnedXp,
      });
      setFinished(true);
    } else {
      const nextIdx = qIndex + 1;
      setQIndex(nextIdx);
      setPicked(null);
      if (mode === 'listening' && questions[nextIdx]) {
        setTimeout(() => speechEngine.speak(questions[nextIdx].audioText), 150);
      }
    }
  };

  const modeCards: Array<{
    id: QuizMode;
    title: string;
    zh: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }> = [
    {
      id: 'meaning',
      title: 'Meaning Match',
      zh: '词义配对',
      desc: 'See a Mandarin word in Hanzi and pick the right English meaning.',
      icon: BookA,
      accent: 'text-[#D6453A] bg-[#D6453A]/10 dark:text-[#F87171]',
    },
    {
      id: 'listening',
      title: 'Listening Quiz',
      zh: '听力测试',
      desc: 'Hear warm Mandarin audio and identify the matching Hanzi & Pinyin.',
      icon: Headphones,
      accent: 'text-[#2A7B6F] bg-[#2A7B6F]/10 dark:text-[#34D399]',
    },
    {
      id: 'tone',
      title: 'Tone Trainer',
      zh: '声调训练',
      desc: 'Inspect Hanzi + toneless pinyin and select the accurate tone marks.',
      icon: AudioLines,
      accent: 'text-[#B4780E] bg-[#D99B26]/15 dark:text-[#FBBF24]',
    },
    {
      id: 'fillblank',
      title: 'Fill-in-the-Blank',
      zh: '选词填空',
      desc: 'Complete natural HSK 1–9 sentences using contextual vocabulary.',
      icon: TextCursorInput,
      accent: 'text-[#2563EB] bg-[#2563EB]/10 dark:text-[#60A5FA]',
    },
  ];

  // Mode Picker Hub
  if (!mode) {
    return (
      <div className="space-y-6 pb-8">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
            10 Questions per Round · Combo Multiplier
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB] mt-0.5">
            Mandarin Quizzes <span className="font-display font-normal text-[#D6453A]">趣味测验</span>
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Choose a quiz mode below. Missed words are automatically queued in your Weak Words deck.
          </p>
        </div>

        <QuickLookupStrip compact />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {modeCards.map((c) => {
            const Icon = c.icon;
            return (
              <motion.button
                key={c.id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => startQuiz(c.id)}
                className="text-left p-6 rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] hover:border-[#D6453A]/50 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${c.accent}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="font-hanzi text-xs font-bold text-[#78716C] dark:text-[#A8A29E]">
                      {c.zh}
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
                    {c.title}
                  </h2>
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1.5 leading-relaxed">
                    {c.desc}
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-[#EFEAE1] dark:border-[#2A2A34] flex items-center justify-between text-xs font-bold">
                  <span className="text-[#2A7B6F] dark:text-[#34D399]">10 Questions</span>
                  <span className="inline-flex items-center gap-1 text-[#D6453A] dark:text-[#F87171]">
                    Start Round <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Recent Quiz Scores */}
        {state.quizHistory.length > 0 && (
          <div className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-5">
            <h3 className="text-sm font-extrabold text-[#1C1917] dark:text-[#F5F2EB] mb-3">
              Recent Quiz Rounds
            </h3>
            <div className="space-y-2">
              {state.quizHistory.slice(0, 5).map((rec, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between text-xs px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#141418]"
                >
                  <span className="font-bold capitalize text-[#1C1917] dark:text-[#F5F2EB]">
                    {rec.mode === 'fillblank' ? 'Fill-in-the-Blank' : `${rec.mode} Quiz`}
                  </span>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className="font-bold text-[#2A7B6F] dark:text-[#34D399]">
                      {rec.score}/{rec.total}
                    </span>
                    <span className="font-bold text-[#D99B26]">+{rec.xpEarned} XP</span>
                    <span className="text-[#78716C]">{rec.date}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Summary Screen
  if (finished) {
    const pct = Math.round((score / Math.max(1, questions.length)) * 100);
    return (
      <div className="max-w-xl mx-auto py-8">
        <div className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-8 text-center space-y-5 shadow-sm">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#D99B26]/15 text-[#D99B26] flex items-center justify-center">
            <Trophy className="w-9 h-9" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
              {pct >= 80 ? '太棒了! Outstanding!' : pct >= 50 ? '不错! Nice Progress!' : '继续加油! Keep Going!'}
            </h2>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
              You scored {score} out of {questions.length} ({pct}%)
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#FAF7F2] dark:bg-[#141418]">
              <div className="text-lg font-extrabold text-[#2A7B6F] dark:text-[#34D399] tabular-nums">
                {pct}%
              </div>
              <div className="text-[11px] font-semibold text-[#57534E] dark:text-[#A8A29E]">
                Accuracy
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FAF7F2] dark:bg-[#141418]">
              <div className="text-lg font-extrabold text-[#D6453A] dark:text-[#F87171] tabular-nums">
                {maxCombo}x
              </div>
              <div className="text-[11px] font-semibold text-[#57534E] dark:text-[#A8A29E]">
                Best Combo
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FAF7F2] dark:bg-[#141418]">
              <div className="text-lg font-extrabold text-[#D99B26] tabular-nums">
                +{earnedXp}
              </div>
              <div className="text-[11px] font-semibold text-[#57534E] dark:text-[#A8A29E]">
                XP Earned
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startQuiz(mode)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D6453A] hover:bg-[#B7352B] text-white font-bold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
            <button
              type="button"
              onClick={() => setMode(null)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] font-bold text-sm text-[#1C1917] dark:text-[#F5F2EB] cursor-pointer"
            >
              All Quiz Modes
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Question Stage
  const isCorrect = picked === currentQ?.correctValue;
  const comboMultiplier = combo >= 6 ? '2x' : combo >= 3 ? '1.5x' : '1x';

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setMode(null)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#57534E] dark:text-[#A8A29E] hover:text-[#D6453A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Modes
        </button>

        <div className="flex items-center gap-3">
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D99B26]/15 text-[#B4780E] dark:text-[#FBBF24] text-xs font-extrabold">
              <Flame className="w-3.5 h-3.5 fill-current" /> {combo} Streak ({comboMultiplier})
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2A7B6F] dark:text-[#34D399] tabular-nums">
            <Sparkles className="w-3.5 h-3.5" /> +{earnedXp} XP
          </span>
          <span className="text-xs font-bold text-[#57534E] dark:text-[#A8A29E] tabular-nums">
            {qIndex + 1} / {questions.length}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 rounded-full bg-[#E7E2D8] dark:bg-[#2A2A34] overflow-hidden">
        <div
          className="h-full bg-[#D6453A] transition-all duration-300"
          style={{ width: `${((qIndex + (picked ? 1 : 0)) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      {currentQ && (
        <div className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="text-center space-y-3">
            {mode === 'listening' ? (
              <div className="py-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
                  {currentQ.promptMain}
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => speechEngine.speak(currentQ.audioText)}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#D6453A] hover:bg-[#B7352B] text-white font-bold text-sm shadow-md cursor-pointer"
                  >
                    <Volume2 className="w-5 h-5" /> Play Audio
                  </button>
                  <button
                    type="button"
                    onClick={() => speechEngine.speak(currentQ.audioText, { slow: true })}
                    className="px-4 py-3.5 rounded-2xl border border-[#E7E2D8] dark:border-[#2E2E38] text-xs font-bold text-[#1C1917] dark:text-[#F5F2EB] cursor-pointer"
                  >
                    Slow
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div
                  className={`font-hanzi font-bold text-[#1C1917] dark:text-[#F5F2EB] ${
                    mode === 'fillblank' ? 'text-2xl sm:text-3xl leading-relaxed' : 'text-5xl sm:text-6xl'
                  }`}
                >
                  {currentQ.promptMain}
                </div>
                {currentQ.promptSub && (
                  <p className="text-sm font-medium text-[#57534E] dark:text-[#A8A29E]">
                    {currentQ.promptSub}
                  </p>
                )}
                {mode !== 'tone' && (
                  <button
                    type="button"
                    onClick={() => speechEngine.speak(currentQ.audioText)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] text-xs font-semibold text-[#D6453A] dark:text-[#F87171] cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Hear Audio
                  </button>
                )}
              </>
            )}
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQ.options.map((opt) => {
              const selected = picked === opt.value;
              const isRightOpt = opt.value === currentQ.correctValue;
              let btnStyle =
                'border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] hover:border-[#D6453A]/60 text-[#1C1917] dark:text-[#F5F2EB]';
              if (picked !== null) {
                if (isRightOpt) {
                  btnStyle =
                    'border-[#2A7B6F] bg-[#2A7B6F]/12 text-[#2A7B6F] dark:text-[#34D399]';
                } else if (selected) {
                  btnStyle =
                    'border-[#D6453A] bg-[#D6453A]/12 text-[#D6453A] dark:text-[#F87171]';
                } else {
                  btnStyle =
                    'border-[#E7E2D8] dark:border-[#2E2E38] opacity-55 text-[#57534E]';
                }
              }

              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => handleSelectOption(opt.value)}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${btnStyle}`}
                >
                  <div
                    className={`font-bold ${
                      mode === 'listening' || mode === 'fillblank'
                        ? 'font-hanzi text-xl'
                        : mode === 'tone'
                        ? 'text-lg'
                        : 'text-sm'
                    }`}
                  >
                    {mode === 'tone' ? (
                      <TonePinyin pinyin={opt.label} forceColors={picked !== null ? state.toneColorsEnabled : false} />
                    ) : (
                      opt.label
                    )}
                  </div>
                  {opt.sub && (
                    <div className="text-xs font-semibold mt-0.5 opacity-85">
                      <TonePinyin pinyin={opt.sub} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback Banner */}
          {picked !== null && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isCorrect
                  ? 'bg-[#2A7B6F]/10 border border-[#2A7B6F]/30'
                  : 'bg-[#D6453A]/10 border border-[#D6453A]/30'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-[#2A7B6F] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#D6453A] shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-sm font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
                    {isCorrect ? 'Correct! 对了!' : 'Not quite — added to Weak Words'}
                  </div>
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5 font-hanzi">
                    {currentQ.explanation}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1C1917] dark:bg-[#F5F2EB] text-white dark:text-[#141418] font-bold text-xs shrink-0 cursor-pointer"
              >
                {qIndex + 1 >= questions.length ? 'See Results' : 'Next'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
};

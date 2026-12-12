import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Gamepad2,
  GraduationCap,
  Layers,
  PenTool,
  Play,
  ScrollText,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppView } from '../types/mandarin';
import { MUST_WRITE_CHARACTERS, VOCABULARY } from '../data/vocabulary';
import { GRADED_STORIES } from '../data/stories';
import { MASCOT_PHRASES } from '../data/mascotPhrases';
import { speechEngine } from '../utils/speechEngine';
import { MascotImage } from '../components/common/MascotImage';
import { TonePinyin } from '../components/common/TonePinyin';
import { DailyMixModal } from '../components/common/DailyMixModal';
import { AchievementsCard } from '../components/common/AchievementsCard';
import { QuickLookupStrip } from '../components/common/QuickLookupStrip';
import { HSK_LEVELS, HSK_LEVEL_META } from '../utils/hskMeta';

interface DashboardViewProps {
  onNavigate: (view: AppView) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { state, setHskFilter } = useApp();
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [bounceKey, setBounceKey] = useState(0);
  const [mixOpen, setMixOpen] = useState(false);

  // Word of the Day (deterministic per calendar date)
  const wordOfTheDay = useMemo(() => {
    const now = new Date();
    const daySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
    return VOCABULARY[daySeed % VOCABULARY.length];
  }, []);

  const hskStats = useMemo(() => {
    return HSK_LEVELS.map((level) => {
      const words = VOCABULARY.filter((w) => w.hskLevel === level);
      const learned = words.filter((w) => state.learnedWordIds.includes(w.id)).length;
      const pct = Math.round((learned / Math.max(1, words.length)) * 100);
      return {
        meta: HSK_LEVEL_META[level],
        total: words.length,
        learned,
        pct,
      };
    });
  }, [state.learnedWordIds]);

  const dailyPct = Math.min(100, Math.round((state.dailyXp / state.dailyGoalXp) * 100));
  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - dailyPct / 100);

  const currentPhrase = MASCOT_PHRASES[phraseIndex];

  const handleMascotCheer = () => {
    const nextIdx = (phraseIndex + 1) % MASCOT_PHRASES.length;
    setPhraseIndex(nextIdx);
    setBounceKey((k) => k + 1);
    speechEngine.speak(MASCOT_PHRASES[nextIdx].hanzi);
  };

  const modules: Array<{
    id: AppView;
    title: string;
    zh: string;
    desc: string;
    stat: string;
    accent: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'vocab',
      title: 'Vocabulary Explorer',
      zh: '核心词汇',
      desc: 'Browse 15 practical HSK 1–6 topic clusters with tone colors & slow audio.',
      stat: `${state.learnedWordIds.length}/${VOCABULARY.length} learned`,
      accent: 'text-[#D6453A] bg-[#D6453A]/10 dark:text-[#F87171]',
      icon: BookOpen,
    },
    {
      id: 'flashcards',
      title: '3D Flashcards',
      zh: '互动闪卡',
      desc: 'Flip smooth 3D cards, rate confidence, and drill weak words.',
      stat: `${state.weakWordIds.length} weak to review`,
      accent: 'text-[#2A7B6F] bg-[#2A7B6F]/10 dark:text-[#34D399]',
      icon: Layers,
    },
    {
      id: 'quiz',
      title: '4-Mode Quizzes',
      zh: '趣味测验',
      desc: 'Meaning Match, Listening, Tone Trainer, and Fill-in-the-Blank.',
      stat: `${state.quizHistory.length} rounds completed`,
      accent: 'text-[#B4780E] bg-[#D99B26]/15 dark:text-[#FBBF24]',
      icon: GraduationCap,
    },
    {
      id: 'stories',
      title: 'Graded Short Stories',
      zh: '分级阅读',
      desc: 'Tap any word for instant definitions & listen with live paragraph sync.',
      stat: `${state.completedStoryIds.length}/${GRADED_STORIES.length} read`,
      accent: 'text-[#2563EB] bg-[#2563EB]/10 dark:text-[#60A5FA]',
      icon: ScrollText,
    },
    {
      id: 'writing',
      title: 'Hanzi Writing Studio',
      zh: '田字格练字',
      desc: 'Master HSK 1–6 stroke order over a traditional Tian Zi Ge grid.',
      stat: `${state.writingMasteredChars.length}/${MUST_WRITE_CHARACTERS.length} ★ mastered`,
      accent: 'text-[#D6453A] bg-[#D6453A]/10 dark:text-[#F87171]',
      icon: PenTool,
    },
    {
      id: 'games',
      title: 'Games Hub',
      zh: '汉字游戏',
      desc: 'Play Memory Match, Sentence Builder, and Falling Words Arcade.',
      stat: `Best arcade: ${state.fallingWordsHighScore}`,
      accent: 'text-[#2A7B6F] bg-[#2A7B6F]/10 dark:text-[#34D399]',
      icon: Gamepad2,
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* HERO SHOWCASE CARD */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-6 sm:p-8 shadow-sm">
        {/* Subtle decorative calligraphy watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -right-4 -top-6 font-display text-[170px] leading-none text-[#D6453A]/[0.04] dark:text-white/[0.03]"
        >
          汉乐
        </div>

        <div className="relative grid grid-cols-1 xl:grid-cols-12 gap-8 items-center">
          {/* Left: Mascot Showcase + Clickable Speech Bubble */}
          <div className="xl:col-span-5 flex flex-col sm:flex-row xl:flex-col 2xl:flex-row items-center gap-5">
            {/* Mascot Frame with floating motion, pastel gradient, sparkles, and 小乐 seal badge */}
            <motion.button
              key={bounceKey}
              type="button"
              onClick={handleMascotCheer}
              initial={{ scale: 1 }}
              animate={bounceKey > 0 ? { scale: [1, 1.07, 0.95, 1.02, 1] } : { scale: 1 }}
              transition={{ duration: 0.45 }}
              aria-label="Click 小乐 mascot to hear an encouraging Mandarin phrase"
              className="relative group shrink-0 cursor-pointer focus:outline-none"
            >
              {/* Twinkling corner sparkles */}
              <Sparkles className="w-5 h-5 text-[#D99B26] absolute -top-2.5 -left-2.5 animate-twinkle pointer-events-none z-20" />
              <Sparkles className="w-4 h-4 text-[#D6453A] absolute -bottom-1.5 -left-2 animate-twinkle-delayed pointer-events-none z-20" />
              <Sparkles className="w-4 h-4 text-[#2A7B6F] absolute -top-2 -right-2 animate-twinkle-delayed pointer-events-none z-20" />

              {/* Softly rounded pastel-gradient frame */}
              <div className="animate-mascot-float p-2 rounded-[28px] bg-gradient-to-br from-[#FDE8E2] via-[#FDF5E6] to-[#E3F3EE] dark:from-[#332427] dark:via-[#292622] dark:to-[#1E2E2B] shadow-lg shadow-[#D6453A]/10 ring-1 ring-[#E7E2D8] dark:ring-[#3A3A46] group-hover:ring-[#D6453A]/50 transition-all">
                <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-[22px] overflow-hidden bg-white dark:bg-[#141418]">
                  <MascotImage className="w-full h-full" alt="小乐 animated chibi mascot" />
                </div>
              </div>

              {/* Traditional Vermilion Seal Badge (小乐) */}
              <div className="absolute -bottom-1.5 -right-1.5 z-20 px-2.5 py-1 rounded-xl bg-[#D6453A] text-white font-display text-sm tracking-wider shadow-md border-2 border-white dark:border-[#1E1E24]">
                小乐
              </div>
            </motion.button>

            {/* Interactive Mandarin Speech Bubble */}
            <motion.button
              type="button"
              onClick={handleMascotCheer}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="relative flex-1 text-left p-4 rounded-2xl bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] hover:border-[#D6453A]/50 transition-all shadow-xs cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#D6453A] dark:text-[#F87171]">
                  小乐 says · Tap to speak
                </span>
                <Volume2 className="w-4 h-4 text-[#D6453A] dark:text-[#F87171]" />
              </div>
              <p className="font-hanzi text-lg font-bold text-[#1C1917] dark:text-[#F5F2EB] leading-snug">
                {currentPhrase.hanzi}
              </p>
              <p className="text-xs font-semibold mt-1">
                <TonePinyin pinyin={currentPhrase.pinyin} />
              </p>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">
                {currentPhrase.english}
              </p>
            </motion.button>
          </div>

          {/* Right: Title, Daily Goal Ring, HSK 1 & 2 Mastery Bars, Daily 5-Minute Mix CTA */}
          <div className="xl:col-span-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2A7B6F]/10 text-[#2A7B6F] dark:text-[#34D399] text-[11px] font-bold mb-2">
                  Official HSK 3.0 (2025/2026) · Elementary 1–3 · Intermediate 4–6 · Advanced 7–9
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1917] dark:text-[#F5F2EB]">
                  Welcome to <span className="text-[#D6453A] dark:text-[#F87171]">HànLingo</span>{' '}
                  <span className="font-display font-normal text-[#2A7B6F] dark:text-[#34D399]">
                    汉乐
                  </span>
                </h1>
                <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
                  Aligned with the revised HSK 3.0 syllabus (10,898 official words across Levels 1–9) plus curated stories, drills, and Tian Zi Ge writing.
                </p>
              </div>

              {/* Compact Circular Daily Goal Progress Ring */}
              <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] shrink-0 self-start sm:self-center">
                <div className="relative w-[76px] h-[76px]">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
                    <circle
                      cx="40"
                      cy="40"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="7"
                      className="text-[#E7E2D8] dark:text-[#2A2A34]"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r={ringRadius}
                      fill="none"
                      stroke="#2A7B6F"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                      className="transition-all duration-700"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-sm font-extrabold tabular-nums text-[#1C1917] dark:text-[#F5F2EB]">
                      {dailyPct}%
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                    Daily Goal
                  </div>
                  <div className="text-xs font-bold tabular-nums text-[#2A7B6F] dark:text-[#34D399]">
                    {state.dailyXp} / {state.dailyGoalXp} XP
                  </div>
                  <div className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                    Keep your {state.streak}d streak!
                  </div>
                </div>
              </div>
            </div>

            {/* HSK 3.0 Levels 1–9 Mastery Bars (click any level to filter & explore) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {hskStats.map(({ meta, learned, total, pct }) => {
                const isSelected = state.hskFilter === meta.level;
                return (
                  <button
                    key={String(meta.level)}
                    type="button"
                    onClick={() => {
                      setHskFilter(meta.level);
                      onNavigate('vocab');
                    }}
                    className={`text-left p-2.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white dark:bg-[#23232C] border-[#D6453A]/60 shadow-xs'
                        : 'bg-[#FAF7F2] dark:bg-[#141418] border-[#E7E2D8] dark:border-[#2E2E38] hover:border-[#D6453A]/45'
                    }`}
                    title={`${meta.label} (${meta.band} · Official target: ${meta.officialCumulativeWords.toLocaleString()} cumulative words)`}
                  >
                    <div className="flex items-center justify-between text-[11px] mb-1 gap-1">
                      <span className="font-extrabold text-[#1C1917] dark:text-[#F5F2EB] truncate">
                        {meta.label}
                      </span>
                      <span className={`font-bold tabular-nums shrink-0 ${meta.textClass}`}>
                        {learned}/{total}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E7E2D8] dark:bg-[#2A2A34] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${meta.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[9px] font-semibold text-[#78716C] dark:text-[#A8A29E]">
                      <span>{meta.band}</span>
                      <span className="tabular-nums">
                        {meta.officialCumulativeWords.toLocaleString()}w
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Primary Action Row */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setMixOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#D6453A] hover:bg-[#B7352B] active:scale-[0.98] text-white font-bold text-sm shadow-md shadow-[#D6453A]/20 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Daily 5-Minute Mix
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/20">
                  +30 XP
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('writing')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] hover:border-[#2A7B6F] text-sm font-bold text-[#1C1917] dark:text-[#F5F2EB] transition-colors cursor-pointer"
              >
                <PenTool className="w-4 h-4 text-[#2A7B6F]" />
                Practice Hanzi Strokes
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* INSTANT DICTIONARY & ANY-HANZI STROKE GUIDE */}
      <QuickLookupStrip />

      {/* WORD OF THE DAY CARD */}
      <section className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-5">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] flex flex-col items-center justify-center shrink-0">
              <span className="font-hanzi text-3xl sm:text-4xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                {wordOfTheDay.hanzi}
              </span>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#D6453A] dark:text-[#F87171]">
                HSK {wordOfTheDay.hskLevel}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D99B26]">
                  ★ Word of the Day
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] text-[#57534E] dark:text-[#A8A29E]">
                  {wordOfTheDay.partOfSpeech} · {wordOfTheDay.topic}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <TonePinyin pinyin={wordOfTheDay.pinyin} className="text-lg font-bold" />
                <span className="text-lg font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                  {wordOfTheDay.meaning}
                </span>
              </div>

              {/* Example sentence */}
              <div className="pt-1 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => speechEngine.speak(wordOfTheDay.example.hanzi)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2A7B6F]/10 hover:bg-[#2A7B6F]/20 text-[#2A7B6F] dark:text-[#34D399] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span className="font-hanzi">{wordOfTheDay.example.hanzi}</span>
                </button>
                <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  {wordOfTheDay.example.english}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => speechEngine.speak(wordOfTheDay.hanzi)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D6453A]/10 hover:bg-[#D6453A] text-[#D6453A] hover:text-white dark:text-[#F87171] dark:hover:text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <Volume2 className="w-4 h-4" /> Listen
            </button>
            <button
              type="button"
              onClick={() => speechEngine.speak(wordOfTheDay.hanzi, { slow: true })}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] hover:border-[#2A7B6F] text-xs font-bold text-[#1C1917] dark:text-[#F5F2EB] transition-colors cursor-pointer"
            >
              Slow
            </button>
          </div>
        </div>
      </section>

      {/* QUICK-LAUNCH CARDS FOR ALL 6 LEARNING MODULES */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
            Learning Studio
          </h2>
          <span className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E]">
            6 Interactive Modules
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <motion.button
                key={mod.id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => onNavigate(mod.id)}
                className="group text-left p-5 rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] hover:border-[#D6453A]/50 shadow-xs hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${mod.accent}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-hanzi text-xs font-bold text-[#78716C] dark:text-[#A8A29E]">
                      {mod.zh}
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-[#1C1917] dark:text-[#F5F2EB] group-hover:text-[#D6453A] dark:group-hover:text-[#F87171] transition-colors">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1.5 leading-relaxed">
                    {mod.desc}
                  </p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#EFEAE1] dark:border-[#2A2A34] flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#2A7B6F] dark:text-[#34D399]">
                    {mod.stat}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1C1917] dark:text-[#F5F2EB] group-hover:translate-x-0.5 transition-transform">
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      <AchievementsCard state={state} />

      <DailyMixModal open={mixOpen} onClose={() => setMixOpen(false)} />
    </div>
  );
};

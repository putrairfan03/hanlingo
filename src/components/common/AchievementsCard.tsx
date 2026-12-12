import React from 'react';
import { Award, CheckCircle2, Flame, Gamepad2, GraduationCap, Lock, PenTool, ScrollText, Sparkles, Trophy } from 'lucide-react';
import { UserState } from '../../types/mandarin';

interface ScholarRank {
  title: string;
  zh: string;
  minXp: number;
  nextXp: number | null;
}

const RANKS: ScholarRank[] = [
  { title: 'Mandarin Sprout', zh: '初学萌新', minXp: 0, nextXp: 150 },
  { title: 'Hanzi Explorer', zh: '汉字探索者', minXp: 150, nextXp: 400 },
  { title: 'Tone Weaver', zh: '声调达人', minXp: 400, nextXp: 800 },
  { title: 'Story Scholar', zh: '书香学者', minXp: 800, nextXp: 1500 },
  { title: 'Ink & Jade Adept', zh: '墨玉名士', minXp: 1500, nextXp: 2800 },
  { title: 'HànLingo Master', zh: '汉乐大师', minXp: 2800, nextXp: null },
];

export function getScholarRank(xp: number): ScholarRank {
  let current = RANKS[0];
  for (const r of RANKS) {
    if (xp >= r.minXp) current = r;
  }
  return current;
}

interface AchievementDef {
  id: string;
  title: string;
  zh: string;
  desc: string;
  unlocked: (s: UserState) => boolean;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach-words-10',
    title: 'First 10 Words',
    zh: '初识十词',
    desc: 'Learn 10 Mandarin words',
    unlocked: (s) => s.learnedWordIds.length >= 10,
    icon: Sparkles,
    accent: 'text-[#D6453A] bg-[#D6453A]/12 dark:text-[#F87171]',
  },
  {
    id: 'ach-words-50',
    title: 'Lexicon Builder',
    zh: '词汇达人',
    desc: 'Learn 50 Mandarin words',
    unlocked: (s) => s.learnedWordIds.length >= 50,
    icon: Award,
    accent: 'text-[#2A7B6F] bg-[#2A7B6F]/12 dark:text-[#34D399]',
  },
  {
    id: 'ach-streak-3',
    title: '3-Day Flame',
    zh: '三日坚持',
    desc: 'Reach a 3-day study streak',
    unlocked: (s) => s.streak >= 3,
    icon: Flame,
    accent: 'text-[#B4780E] bg-[#D99B26]/15 dark:text-[#FBBF24]',
  },
  {
    id: 'ach-stories-3',
    title: 'Story Collector',
    zh: '故事书虫',
    desc: 'Complete 3 graded stories',
    unlocked: (s) => s.completedStoryIds.length >= 3,
    icon: ScrollText,
    accent: 'text-[#2563EB] bg-[#2563EB]/12 dark:text-[#60A5FA]',
  },
  {
    id: 'ach-writing-5',
    title: 'Brush Apprentice',
    zh: '书法学徒',
    desc: 'Master 5 Hanzi in Freehand Quiz',
    unlocked: (s) => s.writingMasteredChars.length >= 5,
    icon: PenTool,
    accent: 'text-[#7C3AED] bg-[#7C3AED]/12 dark:text-[#A78BFA]',
  },
  {
    id: 'ach-quiz-3',
    title: 'Quiz Ace',
    zh: '测验能手',
    desc: 'Complete 3 quiz rounds',
    unlocked: (s) => s.quizHistory.length >= 3,
    icon: GraduationCap,
    accent: 'text-[#BE185D] bg-[#BE185D]/12 dark:text-[#F472B6]',
  },
  {
    id: 'ach-arcade',
    title: 'Arcade Champion',
    zh: '游戏高手',
    desc: 'Score 80+ in Falling Words',
    unlocked: (s) => s.fallingWordsHighScore >= 80,
    icon: Gamepad2,
    accent: 'text-[#0F766E] bg-[#0F766E]/12 dark:text-[#2DD4BF]',
  },
  {
    id: 'ach-daily-goal',
    title: 'Goal Crusher',
    zh: '今日达标',
    desc: 'Hit 100% of your Daily XP Goal',
    unlocked: (s) => s.dailyXp >= s.dailyGoalXp,
    icon: Trophy,
    accent: 'text-[#B4780E] bg-[#D99B26]/15 dark:text-[#FBBF24]',
  },
];

export const AchievementsCard: React.FC<{ state: UserState }> = ({ state }) => {
  const rank = getScholarRank(state.xp);
  const unlockedCount = ACHIEVEMENTS.filter((a) => a.unlocked(state)).length;
  const rankProgressPct = rank.nextXp
    ? Math.min(100, Math.round(((state.xp - rank.minXp) / (rank.nextXp - rank.minXp)) * 100))
    : 100;

  return (
    <section className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D6453A] to-[#D99B26] text-white flex items-center justify-center shadow-sm shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B4780E] dark:text-[#FBBF24]">
                Scholar Rank
              </span>
              <span className="font-hanzi text-xs font-bold px-2 py-0.5 rounded-full bg-[#D6453A]/10 text-[#D6453A] dark:text-[#F87171]">
                {rank.zh}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
              {rank.title}
            </h2>
          </div>
        </div>

        <div className="sm:w-56 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-[#57534E] dark:text-[#A8A29E]">
              {unlockedCount}/{ACHIEVEMENTS.length} Badges Unlocked
            </span>
            <span className="tabular-nums text-[#2A7B6F] dark:text-[#34D399]">
              {rank.nextXp ? `${state.xp}/${rank.nextXp} XP` : 'MAX RANK'}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#EFEAE1] dark:bg-[#2A2A34] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#D6453A] via-[#D99B26] to-[#2A7B6F] transition-all duration-500"
              style={{ width: `${rankProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Achievement Badges Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {ACHIEVEMENTS.map((ach) => {
          const Icon = ach.icon;
          const isUnlocked = ach.unlocked(state);
          return (
            <div
              key={ach.id}
              className={`p-3.5 rounded-2xl border transition-all ${
                isUnlocked
                  ? 'border-[#2A7B6F]/35 bg-[#FAF7F2] dark:bg-[#141418] shadow-2xs'
                  : 'border-[#EFEAE1] dark:border-[#262630] bg-[#FAF7F2]/40 dark:bg-[#141418]/40 opacity-55'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    isUnlocked
                      ? ach.accent
                      : 'bg-[#E7E2D8]/60 dark:bg-[#2A2A34] text-[#78716C]'
                  }`}
                >
                  {isUnlocked ? <Icon className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                </div>
                {isUnlocked && (
                  <CheckCircle2 className="w-4 h-4 text-[#2A7B6F] dark:text-[#34D399]" />
                )}
              </div>
              <div className="text-xs font-extrabold text-[#1C1917] dark:text-[#F5F2EB] truncate">
                {ach.title}
              </div>
              <div className="font-hanzi text-[10px] font-semibold text-[#D6453A] dark:text-[#F87171]">
                {ach.zh}
              </div>
              <p className="text-[10px] text-[#57534E] dark:text-[#A8A29E] mt-1 leading-snug">
                {ach.desc}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
};

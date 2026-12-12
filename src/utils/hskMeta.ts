import { HskLevel } from '../types/mandarin';

export interface HskLevelMeta {
  level: HskLevel;
  label: string;
  zh: string;
  cefr: string;
  stage: string;
  badgeClass: string;
  barClass: string;
  textClass: string;
}

export const HSK_LEVELS: HskLevel[] = [1, 2, 3, 4, 5, 6];

export const HSK_LEVEL_META: Record<HskLevel, HskLevelMeta> = {
  1: {
    level: 1,
    label: 'HSK 1',
    zh: '入门',
    cefr: 'A1',
    stage: 'Foundation',
    badgeClass: 'bg-[#D6453A]/12 text-[#D6453A] dark:text-[#F87171]',
    barClass: 'bg-[#D6453A]',
    textClass: 'text-[#D6453A] dark:text-[#F87171]',
  },
  2: {
    level: 2,
    label: 'HSK 2',
    zh: '基础',
    cefr: 'A2',
    stage: 'Elementary',
    badgeClass: 'bg-[#2A7B6F]/12 text-[#2A7B6F] dark:text-[#34D399]',
    barClass: 'bg-[#2A7B6F]',
    textClass: 'text-[#2A7B6F] dark:text-[#34D399]',
  },
  3: {
    level: 3,
    label: 'HSK 3',
    zh: '进阶',
    cefr: 'B1',
    stage: 'Intermediate',
    badgeClass: 'bg-[#D99B26]/15 text-[#B4780E] dark:text-[#FBBF24]',
    barClass: 'bg-[#D99B26]',
    textClass: 'text-[#B4780E] dark:text-[#FBBF24]',
  },
  4: {
    level: 4,
    label: 'HSK 4',
    zh: '中级',
    cefr: 'B2',
    stage: 'Upper-Int.',
    badgeClass: 'bg-[#2563EB]/12 text-[#2563EB] dark:text-[#60A5FA]',
    barClass: 'bg-[#2563EB]',
    textClass: 'text-[#2563EB] dark:text-[#60A5FA]',
  },
  5: {
    level: 5,
    label: 'HSK 5',
    zh: '高级',
    cefr: 'C1',
    stage: 'Advanced',
    badgeClass: 'bg-[#7C3AED]/12 text-[#7C3AED] dark:text-[#A78BFA]',
    barClass: 'bg-[#7C3AED]',
    textClass: 'text-[#7C3AED] dark:text-[#A78BFA]',
  },
  6: {
    level: 6,
    label: 'HSK 6',
    zh: '精通',
    cefr: 'C2',
    stage: 'Mastery',
    badgeClass: 'bg-[#BE185D]/12 text-[#BE185D] dark:text-[#F472B6]',
    barClass: 'bg-[#BE185D]',
    textClass: 'text-[#BE185D] dark:text-[#F472B6]',
  },
};

export function getHskBadgeClass(level: HskLevel): string {
  return HSK_LEVEL_META[level].badgeClass;
}

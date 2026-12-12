import { HskLevel } from '../types/mandarin';

export interface HskLevelMeta {
  level: HskLevel;
  label: string;
  shortLabel: string;
  zh: string;
  band: 'Elementary' | 'Intermediate' | 'Advanced';
  officialNewWords: number;
  officialCumulativeWords: number;
  officialHandwritingChars: number;
  badgeClass: string;
  barClass: string;
  textClass: string;
}

export const HSK_LEVELS: HskLevel[] = [1, 2, 3, 4, 5, 6, '7-9'];

export const HSK_LEVEL_META: Record<HskLevel, HskLevelMeta> = {
  1: {
    level: 1,
    label: 'HSK 1',
    shortLabel: '1',
    zh: '初等一',
    band: 'Elementary',
    officialNewWords: 300,
    officialCumulativeWords: 300,
    officialHandwritingChars: 0,
    badgeClass: 'bg-[#D6453A]/12 text-[#D6453A] dark:text-[#F87171]',
    barClass: 'bg-[#D6453A]',
    textClass: 'text-[#D6453A] dark:text-[#F87171]',
  },
  2: {
    level: 2,
    label: 'HSK 2',
    shortLabel: '2',
    zh: '初等二',
    band: 'Elementary',
    officialNewWords: 200,
    officialCumulativeWords: 500,
    officialHandwritingChars: 100,
    badgeClass: 'bg-[#2A7B6F]/12 text-[#2A7B6F] dark:text-[#34D399]',
    barClass: 'bg-[#2A7B6F]',
    textClass: 'text-[#2A7B6F] dark:text-[#34D399]',
  },
  3: {
    level: 3,
    label: 'HSK 3',
    shortLabel: '3',
    zh: '初等三',
    band: 'Elementary',
    officialNewWords: 500,
    officialCumulativeWords: 1000,
    officialHandwritingChars: 250,
    badgeClass: 'bg-[#D99B26]/15 text-[#B4780E] dark:text-[#FBBF24]',
    barClass: 'bg-[#D99B26]',
    textClass: 'text-[#B4780E] dark:text-[#FBBF24]',
  },
  4: {
    level: 4,
    label: 'HSK 4',
    shortLabel: '4',
    zh: '中等四',
    band: 'Intermediate',
    officialNewWords: 1000,
    officialCumulativeWords: 2000,
    officialHandwritingChars: 400,
    badgeClass: 'bg-[#2563EB]/12 text-[#2563EB] dark:text-[#60A5FA]',
    barClass: 'bg-[#2563EB]',
    textClass: 'text-[#2563EB] dark:text-[#60A5FA]',
  },
  5: {
    level: 5,
    label: 'HSK 5',
    shortLabel: '5',
    zh: '中等五',
    band: 'Intermediate',
    officialNewWords: 1600,
    officialCumulativeWords: 3600,
    officialHandwritingChars: 550,
    badgeClass: 'bg-[#7C3AED]/12 text-[#7C3AED] dark:text-[#A78BFA]',
    barClass: 'bg-[#7C3AED]',
    textClass: 'text-[#7C3AED] dark:text-[#A78BFA]',
  },
  6: {
    level: 6,
    label: 'HSK 6',
    shortLabel: '6',
    zh: '中等六',
    band: 'Intermediate',
    officialNewWords: 1800,
    officialCumulativeWords: 5400,
    officialHandwritingChars: 700,
    badgeClass: 'bg-[#BE185D]/12 text-[#BE185D] dark:text-[#F472B6]',
    barClass: 'bg-[#BE185D]',
    textClass: 'text-[#BE185D] dark:text-[#F472B6]',
  },
  '7-9': {
    level: '7-9',
    label: 'HSK 7–9',
    shortLabel: '7–9',
    zh: '高等精通',
    band: 'Advanced',
    officialNewWords: 5600,
    officialCumulativeWords: 11000,
    officialHandwritingChars: 1200,
    badgeClass: 'bg-[#0F766E]/15 text-[#0F766E] dark:text-[#2DD4BF]',
    barClass: 'bg-[#0F766E]',
    textClass: 'text-[#0F766E] dark:text-[#2DD4BF]',
  },
};

export function getHskBadgeClass(level: HskLevel): string {
  return HSK_LEVEL_META[level].badgeClass;
}

export function formatHskLabel(level: HskLevel): string {
  return HSK_LEVEL_META[level].label;
}

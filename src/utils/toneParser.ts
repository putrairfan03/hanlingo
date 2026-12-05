export type ToneNumber = 1 | 2 | 3 | 4 | 5;

const TONE_1_CHARS = 'āēīōūǖĀĒĪŌŪǕ';
const TONE_2_CHARS = 'áéíóúǘÁÉÍÓÚǗ';
const TONE_3_CHARS = 'ǎěǐǒǔǚǍĚǏǑǓǙ';
const TONE_4_CHARS = 'àèìòùǜÀÈÌÒÙǛ';

export const VOWEL_TONE_MAP: Record<string, [string, string, string, string, string]> = {
  a: ['ā', 'á', 'ǎ', 'à', 'a'],
  e: ['ē', 'é', 'ě', 'è', 'e'],
  i: ['ī', 'í', 'ǐ', 'ì', 'i'],
  o: ['ō', 'ó', 'ǒ', 'ò', 'o'],
  u: ['ū', 'ú', 'ǔ', 'ù', 'u'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ', 'ü'],
  v: ['ǖ', 'ǘ', 'ǚ', 'ǜ', 'ü'],
};

const MARKED_TO_BASE: Record<string, string> = {
  ā: 'a', á: 'a', ǎ: 'a', à: 'a',
  ē: 'e', é: 'e', ě: 'e', è: 'e',
  ī: 'i', í: 'i', ǐ: 'i', ì: 'i',
  ō: 'o', ó: 'o', ǒ: 'o', ò: 'o',
  ū: 'u', ú: 'u', ǔ: 'u', ù: 'u',
  ǖ: 'ü', ǘ: 'ü', ǚ: 'ü', ǜ: 'ü',
  Ā: 'A', Á: 'A', Ǎ: 'A', À: 'A',
  Ē: 'E', É: 'E', Ě: 'E', È: 'E',
  Ī: 'I', Í: 'I', Ǐ: 'I', Ì: 'I',
  Ō: 'O', Ó: 'O', Ǒ: 'O', Ò: 'O',
  Ū: 'U', Ú: 'U', Ǔ: 'U', Ù: 'U',
};

export function detectSyllableTone(syllable: string): ToneNumber {
  for (const ch of syllable) {
    if (TONE_1_CHARS.includes(ch)) return 1;
    if (TONE_2_CHARS.includes(ch)) return 2;
    if (TONE_3_CHARS.includes(ch)) return 3;
    if (TONE_4_CHARS.includes(ch)) return 4;
  }
  return 5;
}

export function stripToneMarks(pinyin: string): string {
  return Array.from(pinyin)
    .map((ch) => MARKED_TO_BASE[ch] ?? ch)
    .join('');
}

/**
 * Split a Mandarin pinyin string into display tokens while preserving whitespace and punctuation.
 * Handles both space-separated ("nǐ hǎo") and joined multi-syllable words ("xǐhuan", "shǒujī").
 */
export interface ParsedPinyinSegment {
  text: string;
  tone: ToneNumber | null; // null for punctuation/spaces
}

const PINYIN_SYLLABLE_REGEX =
  /(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(?:[āáǎàaēéěèeīíǐìiōóǒòoūúǔùuǖǘǚǜü]+)(?:ng|n|r(?![āáǎàaēéěèeīíǐìiōóǒòoūúǔùuǖǘǚǜü]))?/gi;

export function parsePinyinToSegments(pinyin: string): ParsedPinyinSegment[] {
  const result: ParsedPinyinSegment[] = [];
  // Split first by spaces & punctuation so word boundaries stay crisp
  const parts = pinyin.split(/(\s+|[.,!?;:'"()，。？！、…—·/-]+)/g).filter(Boolean);

  for (const part of parts) {
    if (/^[\s.,!?;:'"()，。？！、…—·/-]+$/.test(part)) {
      result.push({ text: part, tone: null });
      continue;
    }

    // Check if the token has multiple tone marks or multiple vowel nuclei
    let lastIndex = 0;
    const matches = Array.from(part.matchAll(PINYIN_SYLLABLE_REGEX));
    if (matches.length <= 1) {
      result.push({ text: part, tone: detectSyllableTone(part) });
      continue;
    }

    for (const m of matches) {
      const start = m.index ?? 0;
      if (start > lastIndex) {
        result.push({ text: part.slice(lastIndex, start), tone: null });
      }
      const syl = m[0];
      if (syl) {
        result.push({ text: syl, tone: detectSyllableTone(syl) });
      }
      lastIndex = start + syl.length;
    }
    if (lastIndex < part.length) {
      result.push({ text: part.slice(lastIndex), tone: null });
    }
  }

  return result;
}

export function getToneColorClass(tone: ToneNumber | null, enabled: boolean): string {
  if (!enabled || tone === null) return '';
  switch (tone) {
    case 1:
      return 'tone-1';
    case 2:
      return 'tone-2';
    case 3:
      return 'tone-3';
    case 4:
      return 'tone-4';
    case 5:
    default:
      return 'tone-5';
  }
}

/**
 * Apply a specific tone (1..5) to a plain pinyin syllable following official Pinyin tone placement rules:
 * 1. Always on 'a' or 'e'
 * 2. In 'ou', always on 'o'
 * 3. Otherwise on the last vowel (i, u, ü, o)
 */
export function applyToneToSyllable(plainSyllable: string, tone: ToneNumber): string {
  const lower = stripToneMarks(plainSyllable);
  const idx = (t: ToneNumber) => t - 1;

  const replaceAt = (str: string, pos: number): string => {
    const ch = str[pos];
    const isUpper = ch === ch.toUpperCase() && ch !== ch.toLowerCase();
    const base = ch.toLowerCase();
    const table = VOWEL_TONE_MAP[base];
    if (!table) return str;
    const marked = table[idx(tone)];
    const finalCh = isUpper ? marked.toUpperCase() : marked;
    return str.slice(0, pos) + finalCh + str.slice(pos + 1);
  };

  const lowerNorm = lower.toLowerCase();
  const aPos = lowerNorm.indexOf('a');
  if (aPos !== -1) return replaceAt(lower, aPos);

  const ePos = lowerNorm.indexOf('e');
  if (ePos !== -1) return replaceAt(lower, ePos);

  const ouPos = lowerNorm.indexOf('ou');
  if (ouPos !== -1) return replaceAt(lower, ouPos);

  // Otherwise last vowel
  for (let i = lowerNorm.length - 1; i >= 0; i--) {
    if ('iouü'.includes(lowerNorm[i])) {
      return replaceAt(lower, i);
    }
  }
  return lower;
}

/**
 * Generates 3 plausible tone-shifted distractors for Tone Trainer quizzes.
 */
export function generateToneDistractors(correctPinyin: string): string[] {
  const segments = parsePinyinToSegments(correctPinyin);
  const syllableIndices = segments
    .map((seg, i) => (seg.tone !== null ? i : -1))
    .filter((i) => i !== -1);

  if (syllableIndices.length === 0) return [correctPinyin];

  const candidates = new Set<string>();
  const tonePool: ToneNumber[] = [1, 2, 3, 4];

  let attempts = 0;
  while (candidates.size < 3 && attempts < 40) {
    attempts++;
    const mutated = segments.map((s) => ({ ...s }));
    // Mutate 1 or 2 syllables
    const pickIdx = syllableIndices[attempts % syllableIndices.length];
    const origTone = mutated[pickIdx].tone ?? 1;
    const otherTones = tonePool.filter((t) => t !== origTone);
    const newTone = otherTones[(attempts + pickIdx) % otherTones.length];
    mutated[pickIdx].text = applyToneToSyllable(mutated[pickIdx].text, newTone);

    if (syllableIndices.length > 1 && attempts > 4) {
      const secondIdx = syllableIndices[(attempts + 1) % syllableIndices.length];
      if (secondIdx !== pickIdx) {
        const orig2 = mutated[secondIdx].tone ?? 1;
        const t2 = tonePool.filter((t) => t !== orig2)[attempts % 3];
        mutated[secondIdx].text = applyToneToSyllable(mutated[secondIdx].text, t2);
      }
    }

    const built = mutated.map((s) => s.text).join('');
    if (built !== correctPinyin) {
      candidates.add(built);
    }
  }

  return Array.from(candidates).slice(0, 3);
}

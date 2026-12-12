import { useEffect, useState } from 'react';
import { HskLevel, VocabTopic, VocabWord } from '../types/mandarin';
import { VOCABULARY } from '../data/vocabulary';

type LexiconTuple = [string, string, string, HskLevel, string];

let cachedLexicon: VocabWord[] | null = null;
let inflightPromise: Promise<VocabWord[]> | null = null;

function stripTones(pinyin: string): string {
  return pinyin
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ü/g, 'v')
    .replace(/Ü/g, 'V')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function defaultTopicForLevel(level: HskLevel): VocabTopic {
  if (level === 1 || level === 2) return 'Greetings & Basics';
  if (level === 3) return 'Actions & Verbs';
  if (level === 4) return 'Work & Career';
  if (level === 5) return 'Society & Economy';
  if (level === 6) return 'Culture & History';
  return 'Idioms & Rhetoric';
}

export async function loadOfficialHskLexicon(): Promise<VocabWord[]> {
  if (cachedLexicon) return cachedLexicon;
  if (inflightPromise) return inflightPromise;

  inflightPromise = fetch(`${import.meta.env.BASE_URL}data/hsk30-lexicon.json`)
    .then((res) => {
      if (!res.ok) throw new Error('Failed to load official HSK 3.0 lexicon');
      return res.json() as Promise<LexiconTuple[]>;
    })
    .then((tuples) => {
      const curatedByHanzi = new Map<string, VocabWord>();
      for (const w of VOCABULARY) {
        curatedByHanzi.set(w.hanzi, w);
      }

      const merged: VocabWord[] = [];
      const seen = new Set<string>();

      for (let i = 0; i < tuples.length; i++) {
        const [hanzi, traditional, pinyin, level, meaning] = tuples[i];
        if (!hanzi || seen.has(hanzi)) continue;
        seen.add(hanzi);

        const curated = curatedByHanzi.get(hanzi);
        if (curated) {
          // Prefer our rich curated entry (with example sentence & topic) while keeping official HSK 3.0 level
          merged.push({
            ...curated,
            traditional: traditional || curated.traditional,
            hskLevel: level,
          });
        } else {
          merged.push({
            id: `hsk30-${level}-${i}`,
            hanzi,
            traditional: traditional || undefined,
            pinyin,
            pinyinPlain: stripTones(pinyin),
            meaning: meaning || 'Official HSK 3.0 entry',
            partOfSpeech: hanzi.length === 4 ? 'idiom / phrase' : 'vocab',
            hskLevel: level,
            topic: defaultTopicForLevel(level),
            isMustWrite: false,
            isOfficialLexicon: true,
            example: {
              hanzi: '',
              pinyin: '',
              english: '',
            },
          });
        }
      }

      // Append any curated words not present in the official CSV (e.g. bonus Chengyu)
      for (const w of VOCABULARY) {
        if (!seen.has(w.hanzi)) {
          merged.push(w);
        }
      }

      cachedLexicon = merged;
      return merged;
    });

  return inflightPromise;
}

export function useOfficialHskLexicon(enabled: boolean) {
  const [words, setWords] = useState<VocabWord[]>(() => cachedLexicon ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (cachedLexicon) {
      setWords(cachedLexicon);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    loadOfficialHskLexicon()
      .then((data) => {
        if (!cancelled) {
          setWords(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load lexicon');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { words, loading, error };
}

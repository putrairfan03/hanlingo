import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AudioPreferences, HskFilter, QuizRecord, UserState } from '../types/mandarin';
import { speechEngine, SpeechStatus, STUDIO_BOY_VOICE_URI } from '../utils/speechEngine';

const STORAGE_KEY = 'hanlingo_state_v1';
const VOICE_MIGRATION_KEY = 'hanlingo_boy_voice_v2';

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const DEFAULT_STATE: UserState = {
  xp: 0,
  dailyXp: 0,
  dailyGoalXp: 100,
  streak: 1,
  lastActiveDate: getTodayISO(),
  learnedWordIds: ['w-nihao', 'w-xiexie'],
  weakWordIds: [],
  flashcardMastery: {},
  writingMasteredChars: [],
  completedStoryIds: [],
  quizHistory: [],
  fallingWordsHighScore: 0,
  memoryBestMoves: null,
  hskFilter: 'all',
  toneColorsEnabled: true,
  darkMode: false,
  audioPrefs: {
    voiceURI: STUDIO_BOY_VOICE_URI,
    rate: 0.95,
    soulfulMode: true,
  },
};

function loadInitialState(): UserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<UserState>;
    const today = getTodayISO();
    const yesterday = getYesterdayISO();

    let streak = parsed.streak ?? 1;
    let dailyXp = parsed.dailyXp ?? 0;

    if (parsed.lastActiveDate && parsed.lastActiveDate !== today) {
      dailyXp = 0;
      if (parsed.lastActiveDate === yesterday) {
        streak = (parsed.streak ?? 0) + 1;
      } else {
        streak = 1;
      }
    }

    // One-time upgrade so returning visitors automatically switch from the old female TTS to the new Soulful Boy Voice Actor
    const migrated = localStorage.getItem(VOICE_MIGRATION_KEY) === '1';
    let audioPrefs: AudioPreferences = {
      ...DEFAULT_STATE.audioPrefs,
      ...(parsed.audioPrefs ?? {}),
    };
    if (!migrated) {
      audioPrefs = { ...DEFAULT_STATE.audioPrefs };
      localStorage.setItem(VOICE_MIGRATION_KEY, '1');
    }

    return {
      ...DEFAULT_STATE,
      ...parsed,
      dailyXp,
      streak,
      lastActiveDate: today,
      audioPrefs,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface AppContextValue {
  state: UserState;
  speechStatus: SpeechStatus;
  addXp: (amount: number) => void;
  toggleLearnedWord: (wordId: string) => void;
  markWordLearned: (wordId: string) => void;
  markWordWeak: (wordId: string) => void;
  clearWordWeak: (wordId: string) => void;
  recordFlashcardRating: (wordId: string, rating: 'again' | 'hard' | 'gotit') => void;
  markCharMastered: (char: string) => void;
  markStoryCompleted: (storyId: string) => void;
  recordQuizResult: (record: Omit<QuizRecord, 'date'>) => void;
  updateFallingHighScore: (score: number) => void;
  updateMemoryBestMoves: (moves: number) => void;
  setHskFilter: (filter: HskFilter) => void;
  toggleToneColors: () => void;
  toggleDarkMode: () => void;
  updateAudioPrefs: (partial: Partial<AudioPreferences>) => void;
  quickDrawer: {
    open: boolean;
    tab: 'dictionary' | 'hanzi';
    query: string;
    hanzi: string;
  };
  openDictionary: (initialQuery?: string) => void;
  openHanziGuide: (initialHanzi?: string) => void;
  closeQuickDrawer: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UserState>(loadInitialState);
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>({
    isSpeaking: false,
    currentText: '',
    activeParagraphIndex: null,
  });
  const [quickDrawer, setQuickDrawer] = useState<{
    open: boolean;
    tab: 'dictionary' | 'hanzi';
    query: string;
    hanzi: string;
  }>({
    open: false,
    tab: 'dictionary',
    query: '',
    hanzi: '学',
  });

  const openDictionary = useCallback((initialQuery = '') => {
    setQuickDrawer((prev) => ({
      ...prev,
      open: true,
      tab: 'dictionary',
      query: initialQuery,
    }));
  }, []);

  const openHanziGuide = useCallback((initialHanzi = '学') => {
    setQuickDrawer((prev) => ({
      ...prev,
      open: true,
      tab: 'hanzi',
      hanzi: initialHanzi,
    }));
  }, []);

  const closeQuickDrawer = useCallback(() => {
    setQuickDrawer((prev) => ({ ...prev, open: false }));
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  // Sync speech engine preferences
  useEffect(() => {
    speechEngine.setPreferences(state.audioPrefs);
  }, [state.audioPrefs]);

  // Subscribe to live speech status
  useEffect(() => {
    return speechEngine.subscribe(setSpeechStatus);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const addXp = useCallback((amount: number) => {
    if (amount <= 0) return;
    setState((prev) => ({
      ...prev,
      xp: prev.xp + amount,
      dailyXp: prev.dailyXp + amount,
      lastActiveDate: getTodayISO(),
    }));
  }, []);

  const toggleLearnedWord = useCallback((wordId: string) => {
    setState((prev) => {
      const exists = prev.learnedWordIds.includes(wordId);
      const learnedWordIds = exists
        ? prev.learnedWordIds.filter((id) => id !== wordId)
        : [...prev.learnedWordIds, wordId];
      const weakWordIds = exists ? prev.weakWordIds : prev.weakWordIds.filter((id) => id !== wordId);
      const bonus = exists ? 0 : 5;
      return {
        ...prev,
        learnedWordIds,
        weakWordIds,
        xp: prev.xp + bonus,
        dailyXp: prev.dailyXp + bonus,
      };
    });
  }, []);

  const markWordLearned = useCallback((wordId: string) => {
    setState((prev) => {
      if (prev.learnedWordIds.includes(wordId)) return prev;
      return {
        ...prev,
        learnedWordIds: [...prev.learnedWordIds, wordId],
        weakWordIds: prev.weakWordIds.filter((id) => id !== wordId),
      };
    });
  }, []);

  const markWordWeak = useCallback((wordId: string) => {
    setState((prev) => {
      if (prev.weakWordIds.includes(wordId)) return prev;
      return {
        ...prev,
        weakWordIds: [...prev.weakWordIds, wordId],
      };
    });
  }, []);

  const clearWordWeak = useCallback((wordId: string) => {
    setState((prev) => ({
      ...prev,
      weakWordIds: prev.weakWordIds.filter((id) => id !== wordId),
    }));
  }, []);

  const recordFlashcardRating = useCallback((wordId: string, rating: 'again' | 'hard' | 'gotit') => {
    setState((prev) => {
      const currMastery = prev.flashcardMastery[wordId] ?? 0;
      if (rating === 'again') {
        const weakWordIds = prev.weakWordIds.includes(wordId)
          ? prev.weakWordIds
          : [...prev.weakWordIds, wordId];
        return {
          ...prev,
          weakWordIds,
          flashcardMastery: { ...prev.flashcardMastery, [wordId]: 0 },
        };
      }
      if (rating === 'hard') {
        const weakWordIds = prev.weakWordIds.includes(wordId)
          ? prev.weakWordIds
          : [...prev.weakWordIds, wordId];
        return {
          ...prev,
          xp: prev.xp + 5,
          dailyXp: prev.dailyXp + 5,
          weakWordIds,
          flashcardMastery: { ...prev.flashcardMastery, [wordId]: Math.max(1, currMastery) },
        };
      }
      // 'gotit'
      const nextCount = currMastery + 1;
      const learnedWordIds = prev.learnedWordIds.includes(wordId)
        ? prev.learnedWordIds
        : [...prev.learnedWordIds, wordId];
      return {
        ...prev,
        xp: prev.xp + 10,
        dailyXp: prev.dailyXp + 10,
        learnedWordIds,
        weakWordIds: prev.weakWordIds.filter((id) => id !== wordId),
        flashcardMastery: { ...prev.flashcardMastery, [wordId]: nextCount },
      };
    });
  }, []);

  const markCharMastered = useCallback((char: string) => {
    setState((prev) => {
      const already = prev.writingMasteredChars.includes(char);
      const bonus = already ? 10 : 20;
      return {
        ...prev,
        writingMasteredChars: already ? prev.writingMasteredChars : [...prev.writingMasteredChars, char],
        xp: prev.xp + bonus,
        dailyXp: prev.dailyXp + bonus,
      };
    });
  }, []);

  const markStoryCompleted = useCallback((storyId: string) => {
    setState((prev) => {
      const already = prev.completedStoryIds.includes(storyId);
      const bonus = already ? 10 : 25;
      return {
        ...prev,
        completedStoryIds: already ? prev.completedStoryIds : [...prev.completedStoryIds, storyId],
        xp: prev.xp + bonus,
        dailyXp: prev.dailyXp + bonus,
      };
    });
  }, []);

  const recordQuizResult = useCallback((record: Omit<QuizRecord, 'date'>) => {
    setState((prev) => ({
      ...prev,
      xp: prev.xp + record.xpEarned,
      dailyXp: prev.dailyXp + record.xpEarned,
      quizHistory: [{ ...record, date: getTodayISO() }, ...prev.quizHistory].slice(0, 30),
    }));
  }, []);

  const updateFallingHighScore = useCallback((score: number) => {
    setState((prev) => ({
      ...prev,
      fallingWordsHighScore: Math.max(prev.fallingWordsHighScore, score),
    }));
  }, []);

  const updateMemoryBestMoves = useCallback((moves: number) => {
    setState((prev) => ({
      ...prev,
      memoryBestMoves:
        prev.memoryBestMoves === null ? moves : Math.min(prev.memoryBestMoves, moves),
    }));
  }, []);

  const setHskFilter = useCallback((hskFilter: HskFilter) => {
    setState((prev) => ({ ...prev, hskFilter }));
  }, []);

  const toggleToneColors = useCallback(() => {
    setState((prev) => ({ ...prev, toneColorsEnabled: !prev.toneColorsEnabled }));
  }, []);

  const toggleDarkMode = useCallback(() => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const updateAudioPrefs = useCallback((partial: Partial<AudioPreferences>) => {
    setState((prev) => ({
      ...prev,
      audioPrefs: { ...prev.audioPrefs, ...partial },
    }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        state,
        speechStatus,
        addXp,
        toggleLearnedWord,
        markWordLearned,
        markWordWeak,
        clearWordWeak,
        recordFlashcardRating,
        markCharMastered,
        markStoryCompleted,
        recordQuizResult,
        updateFallingHighScore,
        updateMemoryBestMoves,
        setHskFilter,
        toggleToneColors,
        toggleDarkMode,
        updateAudioPrefs,
        quickDrawer,
        openDictionary,
        openHanziGuide,
        closeQuickDrawer,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export type HskFilter = 'all' | 1 | 2;

export type AppView =
  | 'dashboard'
  | 'vocab'
  | 'flashcards'
  | 'quiz'
  | 'stories'
  | 'writing'
  | 'games';

export type VocabTopic =
  | 'Greetings & Basics'
  | 'People & Family'
  | 'Food & Drink'
  | 'Daily Objects & Tech'
  | 'Places & Locations'
  | 'Transport & Travel'
  | 'Body & Health'
  | 'Time & Numbers'
  | 'Actions & Verbs'
  | 'Grammar & Particles';

export interface VocabWord {
  id: string;
  hanzi: string;
  pinyin: string;
  pinyinPlain: string;
  meaning: string;
  partOfSpeech: string;
  hskLevel: 1 | 2;
  topic: VocabTopic;
  isMustWrite: boolean;
  example: {
    hanzi: string;
    pinyin: string;
    english: string;
  };
}

export interface MustWriteChar {
  char: string;
  pinyin: string;
  meaning: string;
  hskLevel: 1 | 2;
  radicalHint: string;
}

export interface StoryToken {
  hanzi: string;
  pinyin: string;
  english: string;
  isPunctuation?: boolean;
}

export interface StoryParagraph {
  id: string;
  tokens: StoryToken[];
  english: string;
}

export interface StoryQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GradedStory {
  id: string;
  title: string;
  titlePinyin: string;
  titleEnglish: string;
  hskLevel: 1 | 2;
  topic: string;
  readTimeMin: number;
  summary: string;
  paragraphs: StoryParagraph[];
  questions: StoryQuestion[];
}

export interface SentencePuzzle {
  id: string;
  hskLevel: 1 | 2;
  english: string;
  pinyin: string;
  tiles: string[];
  correctHanzi: string;
}

export interface FillBlankItem {
  id: string;
  hskLevel: 1 | 2;
  before: string;
  after: string;
  pinyin: string;
  english: string;
  answer: string;
  options: string[];
}

export interface MascotPhrase {
  hanzi: string;
  pinyin: string;
  english: string;
}

export interface AudioPreferences {
  voiceURI: string; // '' means auto neural ranking
  rate: number; // 0.50 - 1.00, default 0.74
  soulfulMode: boolean; // default true
}

export interface QuizRecord {
  date: string;
  mode: 'meaning' | 'listening' | 'tone' | 'fillblank';
  score: number;
  total: number;
  xpEarned: number;
}

export interface UserState {
  xp: number;
  dailyXp: number;
  dailyGoalXp: number;
  streak: number;
  lastActiveDate: string; // YYYY-MM-DD
  learnedWordIds: string[];
  weakWordIds: string[];
  flashcardMastery: Record<string, number>; // wordId -> consecutive "Got It" count
  writingMasteredChars: string[];
  completedStoryIds: string[];
  quizHistory: QuizRecord[];
  fallingWordsHighScore: number;
  memoryBestMoves: number | null;
  hskFilter: HskFilter;
  toneColorsEnabled: boolean;
  darkMode: boolean;
  audioPrefs: AudioPreferences;
}

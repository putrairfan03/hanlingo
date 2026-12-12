export type HskLevel = 1 | 2 | 3 | 4 | 5 | 6 | '7-9';

export type HskFilter = 'all' | HskLevel;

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
  | 'Grammar & Particles'
  | 'Work & Career'
  | 'Culture & History'
  | 'Society & Economy'
  | 'Science & Environment'
  | 'Idioms & Rhetoric';

export interface VocabWord {
  id: string;
  hanzi: string;
  traditional?: string;
  pinyin: string;
  pinyinPlain: string;
  meaning: string;
  partOfSpeech: string;
  hskLevel: HskLevel;
  topic: VocabTopic;
  isMustWrite: boolean;
  isOfficialLexicon?: boolean;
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
  hskLevel: HskLevel;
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
  hskLevel: HskLevel;
  topic: string;
  readTimeMin: number;
  summary: string;
  culturalNote?: {
    title: string;
    body: string;
  };
  paragraphs: StoryParagraph[];
  questions: StoryQuestion[];
}

export interface SentencePuzzle {
  id: string;
  hskLevel: HskLevel;
  english: string;
  pinyin: string;
  tiles: string[];
  correctHanzi: string;
}

export interface FillBlankItem {
  id: string;
  hskLevel: HskLevel;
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

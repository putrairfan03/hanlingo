import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  Shuffle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VOCABULARY, VOCAB_TOPICS } from '../data/vocabulary';
import { VocabTopic, VocabWord } from '../types/mandarin';
import { speechEngine } from '../utils/speechEngine';
import { TonePinyin } from '../components/common/TonePinyin';

type DeckFilter = 'all' | 'weak' | VocabTopic;

export const FlashcardsView: React.FC = () => {
  const { state, recordFlashcardRating } = useApp();
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('all');
  const [showFrontPinyin, setShowFrontPinyin] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [sessionXp, setSessionXp] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);

  const baseDeck = useMemo(() => {
    const hskFiltered = VOCABULARY.filter((w) =>
      state.hskFilter === 'all' ? true : w.hskLevel === state.hskFilter
    );
    if (deckFilter === 'weak') {
      return hskFiltered.filter((w) => state.weakWordIds.includes(w.id));
    }
    if (deckFilter !== 'all') {
      return hskFiltered.filter((w) => w.topic === deckFilter);
    }
    return hskFiltered;
  }, [deckFilter, state.hskFilter, state.weakWordIds]);

  const [queue, setQueue] = useState<VocabWord[]>([]);

  const rebuildQueue = useCallback(
    (shuffle = false) => {
      const list = [...baseDeck];
      if (shuffle) {
        list.sort(() => Math.random() - 0.5);
      }
      setQueue(list.slice(0, 20));
      setFlipped(false);
      setSessionXp(0);
      setReviewedCount(0);
    },
    [baseDeck]
  );

  useEffect(() => {
    rebuildQueue(false);
    // Only reset when deckFilter or hskFilter changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckFilter, state.hskFilter]);

  const currentCard = queue[0] ?? null;

  const handleRate = useCallback(
    (rating: 'again' | 'hard' | 'gotit') => {
      if (!currentCard) return;
      recordFlashcardRating(currentCard.id, rating);

      if (rating === 'hard') setSessionXp((x) => x + 5);
      if (rating === 'gotit') setSessionXp((x) => x + 10);
      setReviewedCount((c) => c + 1);
      setFlipped(false);

      setQueue((prev) => {
        const [, ...rest] = prev;
        if (rating === 'again') {
          // Reshuffle card back into queue 2–3 cards ahead
          const insertAt = Math.min(rest.length, 2 + Math.floor(Math.random() * 2));
          const next = [...rest];
          next.splice(insertAt, 0, currentCard);
          return next;
        }
        return rest;
      });
    },
    [currentCard, recordFlashcardRating]
  );

  // Keyboard shortcuts: Space to flip, 1/2/3 to rate when flipped
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA') {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (currentCard) setFlipped((f) => !f);
      } else if (flipped && e.key === '1') {
        handleRate('again');
      } else if (flipped && e.key === '2') {
        handleRate('hard');
      } else if (flipped && e.key === '3') {
        handleRate('gotit');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentCard, flipped, handleRate]);

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
            Active Recall Deck
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB] mt-0.5">
            3D Flashcards <span className="font-display font-normal text-[#D6453A]">互动闪卡</span>
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFrontPinyin((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
              showFrontPinyin
                ? 'border-[#2A7B6F] bg-[#2A7B6F]/10 text-[#2A7B6F] dark:text-[#34D399]'
                : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-[#57534E] dark:text-[#A8A29E]'
            }`}
          >
            {showFrontPinyin ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            Front Pinyin
          </button>

          <button
            type="button"
            onClick={() => rebuildQueue(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] hover:border-[#D6453A]/50 text-xs font-bold text-[#1C1917] dark:text-[#F5F2EB] cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" /> Shuffle
          </button>
        </div>
      </div>

      {/* Deck Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setDeckFilter('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
            deckFilter === 'all'
              ? 'bg-[#1C1917] dark:bg-[#F5F2EB] text-white dark:text-[#141418] border-transparent'
              : 'bg-white dark:bg-[#1E1E24] text-[#57534E] dark:text-[#A8A29E] border-[#E7E2D8] dark:border-[#2E2E38]'
          }`}
        >
          All Words
        </button>

        <button
          type="button"
          onClick={() => setDeckFilter('weak')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
            deckFilter === 'weak'
              ? 'bg-[#D6453A] text-white border-[#D6453A]'
              : 'bg-white dark:bg-[#1E1E24] text-[#D6453A] dark:text-[#F87171] border-[#D6453A]/35'
          }`}
        >
          Review Weak Words
          <span className="px-1.5 py-0.2 rounded-full bg-black/10 dark:bg-white/15 text-[10px]">
            {state.weakWordIds.length}
          </span>
        </button>

        <select
          aria-label="Filter flashcards by topic"
          value={deckFilter === 'all' || deckFilter === 'weak' ? '' : deckFilter}
          onChange={(e) =>
            setDeckFilter((e.target.value as VocabTopic) || 'all')
          }
          className="px-3 py-1.5 rounded-full text-xs font-bold border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-[#1C1917] dark:text-[#F5F2EB] focus:outline-none"
        >
          <option value="">By Topic...</option>
          {VOCAB_TOPICS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Main Flashcard Stage */}
      {!currentCard ? (
        <div className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-10 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#2A7B6F]/15 text-[#2A7B6F] dark:text-[#34D399] flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h2 className="text-2xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
            {deckFilter === 'weak' && baseDeck.length === 0
              ? 'No Weak Words Right Now!'
              : 'Deck Complete! 太棒了!'}
          </h2>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
            {reviewedCount > 0
              ? `You reviewed ${reviewedCount} cards and earned +${sessionXp} XP.`
              : 'Select another topic or switch to All Words to keep practicing.'}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                if (deckFilter === 'weak' && baseDeck.length === 0) {
                  setDeckFilter('all');
                } else {
                  rebuildQueue(true);
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D6453A] hover:bg-[#B7352B] text-white font-bold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {deckFilter === 'weak' && baseDeck.length === 0 ? 'Practice All Words' : 'New Shuffled Round'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Status bar */}
          <div className="flex items-center justify-between text-xs font-bold text-[#57534E] dark:text-[#A8A29E]">
            <span>{queue.length} cards remaining in queue</span>
            <span className="inline-flex items-center gap-1 text-[#2A7B6F] dark:text-[#34D399]">
              <Sparkles className="w-3.5 h-3.5" /> Session: +{sessionXp} XP
            </span>
          </div>

          {/* 3D Flip Card */}
          <div className="perspective-1200">
            <motion.div
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.55, type: 'spring', stiffness: 260, damping: 24 }}
              onClick={() => setFlipped((f) => !f)}
              className="relative w-full min-h-[340px] sm:min-h-[370px] preserve-3d cursor-pointer select-none"
            >
              {/* FRONT FACE */}
              <div className="absolute inset-0 backface-hidden rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] shadow-lg shadow-black/[0.04] p-7 sm:p-10 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FAF7F2] dark:bg-[#141418] text-[#D6453A] dark:text-[#F87171] border border-[#E7E2D8] dark:border-[#2E2E38]">
                    HSK {currentCard.hskLevel} · {currentCard.topic}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speechEngine.speak(currentCard.hanzi);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D6453A]/10 hover:bg-[#D6453A] text-[#D6453A] hover:text-white dark:text-[#F87171] dark:hover:text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" /> Audio
                  </button>
                </div>

                <div className="text-center my-auto py-4">
                  <div className="font-hanzi text-6xl sm:text-7xl font-bold text-[#1C1917] dark:text-[#F5F2EB] tracking-wide">
                    {currentCard.hanzi}
                  </div>
                  {showFrontPinyin && (
                    <div className="mt-4">
                      <TonePinyin pinyin={currentCard.pinyin} className="text-xl font-bold" />
                    </div>
                  )}
                </div>

                <div className="text-center text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                  Click card or press <kbd className="px-1.5 py-0.5 rounded bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] font-mono text-[11px]">Space</kbd> to flip
                </div>
              </div>

              {/* BACK FACE */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl border-2 border-[#2A7B6F]/40 bg-white dark:bg-[#1E1E24] shadow-lg shadow-black/[0.05] p-7 sm:p-10 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#2A7B6F]/10 text-[#2A7B6F] dark:text-[#34D399]">
                    {currentCard.partOfSpeech}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speechEngine.speak(currentCard.hanzi);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2A7B6F]/10 hover:bg-[#2A7B6F] text-[#2A7B6F] hover:text-white dark:text-[#34D399] dark:hover:text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" /> Pronounce
                  </button>
                </div>

                <div className="text-center space-y-2 my-auto">
                  <div className="font-hanzi text-4xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                    {currentCard.hanzi}
                  </div>
                  <TonePinyin pinyin={currentCard.pinyin} className="text-2xl font-bold block" />
                  <div className="text-xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB] pt-1">
                    {currentCard.meaning}
                  </div>
                </div>

                {/* Example Sentence */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="p-3.5 rounded-2xl bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-hanzi text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                      {currentCard.example.hanzi}
                    </p>
                    <p className="text-xs mt-0.5">
                      <TonePinyin pinyin={currentCard.example.pinyin} className="font-semibold" />
                    </p>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                      {currentCard.example.english}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speechEngine.speak(currentCard.example.hanzi)}
                    className="p-2.5 rounded-xl bg-white dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] text-[#D6453A] dark:text-[#F87171] hover:border-[#D6453A] shrink-0 cursor-pointer"
                    aria-label="Listen to example sentence"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Self-Rating Controls */}
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => handleRate('again')}
              className="p-3.5 rounded-2xl border border-[#D6453A]/35 bg-[#D6453A]/8 hover:bg-[#D6453A] text-[#D6453A] hover:text-white dark:text-[#F87171] dark:hover:text-white transition-all text-center cursor-pointer"
            >
              <div className="text-sm font-extrabold">Again</div>
              <div className="text-[11px] opacity-80">Re-queue · Key 1</div>
            </button>

            <button
              type="button"
              onClick={() => handleRate('hard')}
              className="p-3.5 rounded-2xl border border-[#D99B26]/40 bg-[#D99B26]/10 hover:bg-[#D99B26] text-[#B4780E] hover:text-white dark:text-[#FBBF24] dark:hover:text-white transition-all text-center cursor-pointer"
            >
              <div className="text-sm font-extrabold">Hard</div>
              <div className="text-[11px] opacity-80">+5 XP · Key 2</div>
            </button>

            <button
              type="button"
              onClick={() => handleRate('gotit')}
              className="p-3.5 rounded-2xl border border-[#2A7B6F]/40 bg-[#2A7B6F]/10 hover:bg-[#2A7B6F] text-[#2A7B6F] hover:text-white dark:text-[#34D399] dark:hover:text-white transition-all text-center cursor-pointer"
            >
              <div className="text-sm font-extrabold">Got It</div>
              <div className="text-[11px] opacity-80">+10 XP · Key 3</div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

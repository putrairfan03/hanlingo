import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  Gamepad2,
  Grid2x2,
  Heart,
  Play,
  Puzzle,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VOCABULARY } from '../data/vocabulary';
import { SENTENCE_PUZZLES } from '../data/sentences';
import { VocabWord } from '../types/mandarin';
import { speechEngine } from '../utils/speechEngine';
import { TonePinyin } from '../components/common/TonePinyin';
import { QuickLookupStrip } from '../components/common/QuickLookupStrip';

type MiniGame = null | 'memory' | 'sentence' | 'falling' | 'sprint';

// ======================================================
// MINI-GAME 1: HANZI MEMORY MATCH
// ======================================================
interface MemoryCard {
  uid: string;
  wordId: string;
  type: 'hanzi' | 'english';
  text: string;
  sub?: string;
  hanziSpeak: string;
}

const MemoryMatchGame: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { state, addXp, updateMemoryBestMoves } = useApp();
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedWordIds, setMatchedWordIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const initGame = useCallback(() => {
    const pool = VOCABULARY.filter((w) =>
      state.hskFilter === 'all' ? true : w.hskLevel === state.hskFilter
    );
    const chosen = [...pool].sort(() => Math.random() - 0.5).slice(0, 6);
    const deck: MemoryCard[] = [];
    for (const w of chosen) {
      deck.push({
        uid: `h-${w.id}`,
        wordId: w.id,
        type: 'hanzi',
        text: w.hanzi,
        sub: w.pinyin,
        hanziSpeak: w.hanzi,
      });
      deck.push({
        uid: `e-${w.id}`,
        wordId: w.id,
        type: 'english',
        text: w.meaning.split(';')[0],
        hanziSpeak: w.hanzi,
      });
    }
    setCards(deck.sort(() => Math.random() - 0.5));
    setFlippedUids([]);
    setMatchedWordIds([]);
    setMoves(0);
    setLocked(false);
  }, [state.hskFilter]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  const isWon = cards.length > 0 && matchedWordIds.length === cards.length / 2;

  const handleFlip = (card: MemoryCard) => {
    if (locked || flippedUids.includes(card.uid) || matchedWordIds.includes(card.wordId)) return;

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (card.type === 'hanzi') {
      speechEngine.speak(card.hanziSpeak);
    }

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      setLocked(true);

      const first = cards.find((c) => c.uid === nextFlipped[0])!;
      const second = card;

      if (first.wordId === second.wordId && first.uid !== second.uid) {
        const nextMatched = [...matchedWordIds, first.wordId];
        setMatchedWordIds(nextMatched);
        setFlippedUids([]);
        setLocked(false);
        speechEngine.speak(first.hanziSpeak);

        if (nextMatched.length === cards.length / 2) {
          addXp(25);
          updateMemoryBestMoves(nextMoves);
        }
      } else {
        setTimeout(() => {
          setFlippedUids([]);
          setLocked(false);
        }, 780);
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#57534E] dark:text-[#A8A29E] hover:text-[#D6453A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Games Hub
        </button>
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] tabular-nums">
            Moves: {moves}
          </span>
          {state.memoryBestMoves !== null && (
            <span className="px-3 py-1.5 rounded-xl bg-[#D99B26]/12 text-[#B4780E] dark:text-[#FBBF24] tabular-nums">
              Best: {state.memoryBestMoves}
            </span>
          )}
          <button
            type="button"
            onClick={initGame}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#D6453A] text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> New Board
          </button>
        </div>
      </div>

      {isWon && (
        <div className="p-5 rounded-2xl bg-[#2A7B6F]/12 border border-[#2A7B6F]/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-[#D99B26]" />
            <div>
              <div className="font-extrabold text-sm text-[#1C1917] dark:text-[#F5F2EB]">
                All 6 Pairs Matched in {moves} Moves! (+25 XP)
              </div>
              <div className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                Sharp Hanzi memory! Try another shuffled round.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={initGame}
            className="px-4 py-2 rounded-xl bg-[#2A7B6F] text-white text-xs font-bold cursor-pointer"
          >
            Play Again
          </button>
        </div>
      )}

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {cards.map((card) => {
          const isMatched = matchedWordIds.includes(card.wordId);
          const isOpen = isMatched || flippedUids.includes(card.uid);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card)}
              className={`h-28 sm:h-32 rounded-2xl border-2 p-3 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                isMatched
                  ? 'border-[#2A7B6F] bg-[#2A7B6F]/12'
                  : isOpen
                  ? 'border-[#D6453A] bg-white dark:bg-[#1E1E24] shadow-md'
                  : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] hover:border-[#D6453A]/50'
              }`}
            >
              {isOpen ? (
                <>
                  <span
                    className={
                      card.type === 'hanzi'
                        ? 'font-hanzi text-2xl sm:text-3xl font-bold text-[#1C1917] dark:text-[#F5F2EB]'
                        : 'text-xs sm:text-sm font-bold text-[#1C1917] dark:text-[#F5F2EB]'
                    }
                  >
                    {card.text}
                  </span>
                  {card.sub && (
                    <TonePinyin pinyin={card.sub} className="text-[11px] font-semibold mt-1" />
                  )}
                </>
              ) : (
                <span className="font-display text-2xl text-[#D6453A]/40">汉</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ======================================================
// MINI-GAME 2: SENTENCE BUILDER
// ======================================================
const SentenceBuilderGame: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { state, addXp } = useApp();
  const puzzles = useMemo(() => {
    const filtered = SENTENCE_PUZZLES.filter((p) =>
      state.hskFilter === 'all' ? true : p.hskLevel === state.hskFilter
    );
    return filtered.length > 0 ? filtered : SENTENCE_PUZZLES;
  }, [state.hskFilter]);

  const [idx, setIdx] = useState(0);
  const current = puzzles[idx % puzzles.length];

  const [scrambled, setScrambled] = useState<string[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [wrongShake, setWrongShake] = useState(false);

  useEffect(() => {
    const shuffled = [...current.tiles].sort(() => Math.random() - 0.5);
    setScrambled(shuffled);
    setSelected([]);
    setSolved(false);
  }, [current]);

  const builtString = selected.map((i) => scrambled[i]).join('');

  const handleCheck = () => {
    if (builtString === current.correctHanzi) {
      setSolved(true);
      addXp(15);
      speechEngine.speak(current.correctHanzi);
    } else {
      setWrongShake(true);
      setTimeout(() => setWrongShake(false), 450);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-8">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#57534E] dark:text-[#A8A29E] hover:text-[#D6453A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Games Hub
        </button>
        <span className="text-xs font-bold text-[#2A7B6F] dark:text-[#34D399]">
          Puzzle {(idx % puzzles.length) + 1} / {puzzles.length} · HSK {current.hskLevel}
        </span>
      </div>

      <motion.div
        animate={wrongShake ? { x: [-6, 6, -5, 5, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-6 sm:p-8 space-y-6 shadow-xs"
      >
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D6453A] dark:text-[#F87171]">
            Arrange the Mandarin Sentence
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB] mt-1">
            “{current.english}”
          </h2>
        </div>

        {/* Built Sentence Tray */}
        <div className="min-h-[68px] p-4 rounded-2xl border-2 border-dashed border-[#D6D3CD] dark:border-[#343440] bg-[#FAF7F2] dark:bg-[#141418] flex flex-wrap gap-2 items-center">
          {selected.length === 0 && (
            <span className="text-xs text-[#78716C] dark:text-[#A8A29E]">
              Click tiles below in the right Chinese word order...
            </span>
          )}
          {selected.map((tileIdx, pos) => (
            <button
              key={`${tileIdx}-${pos}`}
              type="button"
              disabled={solved}
              onClick={() => setSelected((prev) => prev.filter((_, p) => p !== pos))}
              className="px-4 py-2 rounded-xl bg-white dark:bg-[#1E1E24] border border-[#D6453A]/45 font-hanzi font-bold text-base text-[#1C1917] dark:text-[#F5F2EB] shadow-xs cursor-pointer"
            >
              {scrambled[tileIdx]}
            </button>
          ))}
        </div>

        {/* Scrambled Tiles */}
        <div className="flex flex-wrap gap-2.5">
          {scrambled.map((tile, i) => {
            const used = selected.includes(i);
            return (
              <button
                key={`${tile}-${i}`}
                type="button"
                disabled={used || solved}
                onClick={() => setSelected((prev) => [...prev, i])}
                className={`px-4 py-2.5 rounded-xl border font-hanzi font-bold text-base transition-all cursor-pointer ${
                  used
                    ? 'opacity-25 border-dashed border-[#D6D3CD]'
                    : 'bg-[#FAF7F2] dark:bg-[#141418] border-[#E7E2D8] dark:border-[#2E2E38] hover:border-[#2A7B6F] text-[#1C1917] dark:text-[#F5F2EB]'
                }`}
              >
                {tile}
              </button>
            );
          })}
        </div>

        {solved ? (
          <div className="p-4 rounded-2xl bg-[#2A7B6F]/12 border border-[#2A7B6F]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#2A7B6F] dark:text-[#34D399]">
                <CheckCircle2 className="w-4 h-4" /> Perfect! +15 XP
              </div>
              <p className="text-xs font-semibold mt-1">
                <TonePinyin pinyin={current.pinyin} />
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => speechEngine.speak(current.correctHanzi)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] text-xs font-bold text-[#D6453A] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> Replay
              </button>
              <button
                type="button"
                onClick={() => setIdx((n) => n + 1)}
                className="px-4 py-2 rounded-xl bg-[#2A7B6F] hover:bg-[#1F6056] text-white text-xs font-bold cursor-pointer"
              >
                Next Sentence →
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setSelected([])}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#57534E] hover:text-[#D6453A] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Clear
            </button>
            <button
              type="button"
              disabled={selected.length !== scrambled.length}
              onClick={handleCheck}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                selected.length === scrambled.length
                  ? 'bg-[#D6453A] hover:bg-[#B7352B] text-white'
                  : 'bg-[#E7E2D8] dark:bg-[#2A2A34] text-[#78716C] cursor-not-allowed'
              }`}
            >
              Check Sentence
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

// ======================================================
// MINI-GAME 3: FALLING WORDS ARCADE
// ======================================================
interface ActiveBubble {
  id: number;
  word: VocabWord;
  xPct: number; // 15% - 85%
  yPct: number; // 0% - 100%
  speed: number; // % per second
}

const FallingWordsArcade: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { state, addXp, updateFallingHighScore } = useApp();
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [bubble, setBubble] = useState<ActiveBubble | null>(null);
  const [options, setOptions] = useState<VocabWord[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const pool = useMemo(
    () =>
      VOCABULARY.filter((w) =>
        state.hskFilter === 'all' ? true : w.hskLevel === state.hskFilter
      ),
    [state.hskFilter]
  );

  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const bubbleIdRef = useRef(1);

  const spawnBubble = useCallback(
    (currentScore: number) => {
      const target = pool[Math.floor(Math.random() * pool.length)];
      const distractors = pool
        .filter((w) => w.id !== target.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      const opts = [target, ...distractors].sort(() => Math.random() - 0.5);

      const speed = Math.min(24, 11 + Math.floor(currentScore / 40) * 1.4);
      setOptions(opts);
      setBubble({
        id: bubbleIdRef.current++,
        word: target,
        xPct: 20 + Math.random() * 60,
        yPct: 4,
        speed,
      });
    },
    [pool]
  );

  const startArcade = () => {
    scoreRef.current = 0;
    livesRef.current = 3;
    setScore(0);
    setLives(3);
    setGameOver(false);
    setFeedback(null);
    setRunning(true);
    spawnBubble(0);
  };

  useEffect(() => {
    if (!running || gameOver) return;
    let frameId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      setBubble((prev) => {
        if (!prev) return null;
        const nextY = prev.yPct + prev.speed * dt;
        if (nextY >= 88) {
          // Missed!
          const nextLives = livesRef.current - 1;
          livesRef.current = nextLives;
          setLives(nextLives);
          setFeedback(`Missed "${prev.word.hanzi}" (${prev.word.meaning.split(';')[0]})`);
          if (nextLives <= 0) {
            setRunning(false);
            setGameOver(true);
            updateFallingHighScore(scoreRef.current);
            if (scoreRef.current > 0) addXp(Math.min(50, Math.round(scoreRef.current / 4)));
            return null;
          }
          setTimeout(() => spawnBubble(scoreRef.current), 60);
          return null;
        }
        return { ...prev, yPct: nextY };
      });

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [running, gameOver, spawnBubble, updateFallingHighScore, addXp]);

  const handlePickMeaning = (choice: VocabWord) => {
    if (!bubble || !running) return;
    if (choice.id === bubble.word.id) {
      const nextScore = scoreRef.current + 10;
      scoreRef.current = nextScore;
      setScore(nextScore);
      updateFallingHighScore(nextScore);
      setFeedback(`✓ ${bubble.word.hanzi} (${bubble.word.pinyin}) +10`);
      speechEngine.speak(bubble.word.hanzi);
      spawnBubble(nextScore);
    } else {
      const nextLives = livesRef.current - 1;
      livesRef.current = nextLives;
      setLives(nextLives);
      setFeedback(`✗ Wrong! "${bubble.word.hanzi}" means "${bubble.word.meaning.split(';')[0]}"`);
      if (nextLives <= 0) {
        setRunning(false);
        setGameOver(true);
        updateFallingHighScore(scoreRef.current);
        if (scoreRef.current > 0) addXp(Math.min(50, Math.round(scoreRef.current / 4)));
        setBubble(null);
      }
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            onBack();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#57534E] dark:text-[#A8A29E] hover:text-[#D6453A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Games Hub
        </button>

        <div className="flex items-center gap-3 text-xs font-bold">
          <div className="flex items-center gap-1 text-[#D6453A]">
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${i < lives ? 'fill-current' : 'opacity-25'}`}
              />
            ))}
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] tabular-nums">
            Score: {score}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#D99B26]/15 text-[#B4780E] dark:text-[#FBBF24] tabular-nums">
            High: {state.fallingWordsHighScore}
          </span>
        </div>
      </div>

      {/* Arcade Stage */}
      <div className="relative h-[320px] rounded-3xl border-2 border-[#E7E2D8] dark:border-[#2E2E38] bg-gradient-to-b from-[#FAF7F2] via-white to-[#FDEEE9] dark:from-[#141418] dark:via-[#1B1B22] dark:to-[#281C1E] overflow-hidden shadow-inner">
        {/* Danger floor line */}
        <div className="absolute bottom-6 inset-x-0 border-t-2 border-dashed border-[#D6453A]/35" />

        {!running && !gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#D6453A]/12 text-[#D6453A] flex items-center justify-center">
              <Zap className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
                Falling Words Arcade
              </h2>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1 max-w-sm">
                Hanzi bubbles descend from the sky. Click the matching English meaning before they cross the red line!
              </p>
            </div>
            <button
              type="button"
              onClick={startArcade}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#D6453A] hover:bg-[#B7352B] text-white font-bold text-sm shadow-md cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" /> Start Arcade
            </button>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4 bg-white/85 dark:bg-[#141418]/90 backdrop-blur-xs">
            <Trophy className="w-10 h-10 text-[#D99B26]" />
            <div>
              <h2 className="text-2xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
                Game Over! Score: {score}
              </h2>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">
                High Score: {state.fallingWordsHighScore}
              </p>
            </div>
            <button
              type="button"
              onClick={startArcade}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#D6453A] hover:bg-[#B7352B] text-white font-bold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
          </div>
        )}

        {running && bubble && (
          <div
            style={{
              left: `${bubble.xPct}%`,
              top: `${bubble.yPct}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute px-5 py-3 rounded-full bg-white dark:bg-[#1E1E24] border-2 border-[#D6453A] shadow-lg text-center"
          >
            <div className="font-hanzi text-2xl sm:text-3xl font-bold text-[#1C1917] dark:text-[#F5F2EB] leading-none">
              {bubble.word.hanzi}
            </div>
          </div>
        )}
      </div>

      {/* Feedback strip */}
      <div className="min-h-[24px] text-center text-xs font-bold text-[#2A7B6F] dark:text-[#34D399]">
        {feedback ?? (running ? 'Pick the matching English meaning below!' : '')}
      </div>

      {/* Answer Buttons */}
      <div className="grid grid-cols-2 gap-3">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            disabled={!running}
            onClick={() => handlePickMeaning(opt)}
            className="p-4 rounded-2xl border-2 border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] hover:border-[#2A7B6F] active:scale-[0.98] font-bold text-sm text-[#1C1917] dark:text-[#F5F2EB] transition-all cursor-pointer disabled:opacity-45"
          >
            {opt.meaning.split(';')[0]}
          </button>
        ))}
      </div>
    </div>
  );
};

// ======================================================
// MINI-GAME 4: 60-SECOND LIGHTNING SPRINT (限时冲刺)
// ======================================================
const SPRINT_STORAGE_KEY = 'hanlingo_sprint_best_v1';

const LightningSprintGame: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { state, addXp } = useApp();
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(SPRINT_STORAGE_KEY) || 0);
    } catch {
      return 0;
    }
  });
  const [target, setTarget] = useState<VocabWord | null>(null);
  const [choices, setChoices] = useState<VocabWord[]>([]);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);

  const pool = useMemo(
    () =>
      VOCABULARY.filter((w) =>
        state.hskFilter === 'all' ? true : w.hskLevel === state.hskFilter
      ),
    [state.hskFilter]
  );

  const nextRound = useCallback(() => {
    const src = pool.length >= 4 ? pool : VOCABULARY;
    const picked = src[Math.floor(Math.random() * src.length)];
    const distractors = src
      .filter((w) => w.id !== picked.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    setTarget(picked);
    setChoices([picked, ...distractors].sort(() => Math.random() - 0.5));
  }, [pool]);

  const startSprint = () => {
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setTimeLeft(60);
    setFinished(false);
    setFlash(null);
    setRunning(true);
    nextRound();
  };

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timer);
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!finished) return;
    if (score > 0) {
      addXp(Math.min(60, Math.max(10, Math.round(score / 6))));
    }
    if (score > bestScore) {
      setBestScore(score);
      try {
        localStorage.setItem(SPRINT_STORAGE_KEY, String(score));
      } catch {
        // ignore storage error
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const handleAnswer = (opt: VocabWord) => {
    if (!running || !target) return;
    if (opt.id === target.id) {
      const nextCombo = combo + 1;
      const mult = nextCombo >= 8 ? 3 : nextCombo >= 4 ? 2 : 1;
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setScore((s) => s + 10 * mult);
      setFlash('correct');
      speechEngine.speak(target.hanzi);
      setTimeout(() => setFlash(null), 180);
      nextRound();
    } else {
      setCombo(0);
      setFlash('wrong');
      setTimeout(() => setFlash(null), 260);
    }
  };

  const feverMult = combo >= 8 ? 3 : combo >= 4 ? 2 : 1;

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            onBack();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#57534E] dark:text-[#A8A29E] hover:text-[#D6453A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Games Hub
        </button>

        <div className="flex items-center gap-2.5 text-xs font-bold tabular-nums">
          <span
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border ${
              timeLeft <= 10 && running
                ? 'border-[#D6453A] bg-[#D6453A]/15 text-[#D6453A] animate-pulse'
                : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24]'
            }`}
          >
            <Timer className="w-3.5 h-3.5" /> {timeLeft}s
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38]">
            Score: {score}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#D99B26]/15 text-[#B4780E] dark:text-[#FBBF24]">
            Best: {bestScore}
          </span>
        </div>
      </div>

      <div
        className={`rounded-3xl border-2 p-7 sm:p-9 text-center transition-colors shadow-xs ${
          flash === 'correct'
            ? 'border-[#2A7B6F] bg-[#2A7B6F]/10'
            : flash === 'wrong'
            ? 'border-[#D6453A] bg-[#D6453A]/10'
            : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24]'
        }`}
      >
        {!running && !finished ? (
          <div className="space-y-4 py-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D99B26]/15 text-[#B4780E] dark:text-[#FBBF24] flex items-center justify-center">
              <Flame className="w-7 h-7 fill-current" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
                60-Second Lightning Sprint <span className="font-hanzi text-[#D6453A]">限时冲刺</span>
              </h2>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1 max-w-sm mx-auto">
                Match as many Hanzi as you can in 60 seconds! Build a 4+ streak for 2x and 8+ streak for 3x Fever points!
              </p>
            </div>
            <button
              type="button"
              onClick={startSprint}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#D6453A] hover:bg-[#B7352B] text-white font-bold text-sm shadow-md cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" /> Start 60s Sprint
            </button>
          </div>
        ) : finished ? (
          <div className="space-y-4 py-4">
            <Trophy className="w-11 h-11 text-[#D99B26] mx-auto" />
            <div>
              <h2 className="text-2xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
                Time’s Up! Final Score: {score}
              </h2>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">
                Max Combo: {maxCombo} · Personal Best: {bestScore}
              </p>
            </div>
            <button
              type="button"
              onClick={startSprint}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#2A7B6F] hover:bg-[#1F6056] text-white font-bold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Sprint Again
            </button>
          </div>
        ) : (
          target && (
            <div className="space-y-5">
              <div className="flex items-center justify-center gap-2">
                {combo >= 2 && (
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold ${
                      feverMult === 3
                        ? 'bg-[#D6453A] text-white'
                        : feverMult === 2
                        ? 'bg-[#D99B26]/20 text-[#B4780E] dark:text-[#FBBF24]'
                        : 'bg-[#2A7B6F]/15 text-[#2A7B6F] dark:text-[#34D399]'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 fill-current" />
                    {combo} Combo {feverMult > 1 ? `· ${feverMult}x FEVER!` : ''}
                  </span>
                )}
              </div>

              <div>
                <div className="font-hanzi text-5xl sm:text-6xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                  {target.hanzi}
                </div>
                <div className="mt-2">
                  <TonePinyin pinyin={target.pinyin} className="text-base font-bold" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {choices.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleAnswer(opt)}
                    className="p-4 rounded-2xl border-2 border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] hover:border-[#2A7B6F] active:scale-[0.98] font-bold text-sm text-[#1C1917] dark:text-[#F5F2EB] transition-all cursor-pointer"
                  >
                    {opt.meaning.split(';')[0]}
                  </button>
                ))}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};

// ======================================================
// GAMES HUB ROUTER
// ======================================================
export const GamesHubView: React.FC = () => {
  const { state } = useApp();
  const [activeGame, setActiveGame] = useState<MiniGame>(null);

  if (activeGame === 'memory') return <MemoryMatchGame onBack={() => setActiveGame(null)} />;
  if (activeGame === 'sentence') return <SentenceBuilderGame onBack={() => setActiveGame(null)} />;
  if (activeGame === 'falling') return <FallingWordsArcade onBack={() => setActiveGame(null)} />;
  if (activeGame === 'sprint') return <LightningSprintGame onBack={() => setActiveGame(null)} />;

  const games: Array<{
    id: Exclude<MiniGame, null>;
    title: string;
    zh: string;
    desc: string;
    badge: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }> = [
    {
      id: 'memory',
      title: 'Hanzi Memory Match',
      zh: '汉字配对',
      desc: 'Flip editorial cards to pair Mandarin Hanzi with their English meanings in as few moves as possible.',
      badge: state.memoryBestMoves ? `Best: ${state.memoryBestMoves} moves` : '+25 XP per win',
      icon: Grid2x2,
      accent: 'text-[#D6453A] bg-[#D6453A]/10 dark:text-[#F87171]',
    },
    {
      id: 'sentence',
      title: 'Sentence Builder',
      zh: '连词成句',
      desc: 'Tap and arrange scrambled Mandarin word tiles into natural HSK 1–6 sentences and hear them aloud.',
      badge: '+15 XP per sentence',
      icon: Puzzle,
      accent: 'text-[#2A7B6F] bg-[#2A7B6F]/10 dark:text-[#34D399]',
    },
    {
      id: 'falling',
      title: 'Falling Words Arcade',
      zh: '汉字接龙',
      desc: 'Fast-paced reflex challenge! Catch descending Hanzi bubbles by clicking the right English meaning.',
      badge: `High Score: ${state.fallingWordsHighScore}`,
      icon: Zap,
      accent: 'text-[#B4780E] bg-[#D99B26]/15 dark:text-[#FBBF24]',
    },
    {
      id: 'sprint',
      title: '60s Lightning Sprint',
      zh: '限时冲刺',
      desc: 'Beat the 60-second clock! Chain streaks to ignite 2x & 3x Fever multipliers with live 小乐 audio.',
      badge: 'Fever Combos · +XP',
      icon: Flame,
      accent: 'text-[#BE185D] bg-[#BE185D]/12 dark:text-[#F472B6]',
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
          4 Playable Mandarin Mini-Games
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB] mt-0.5">
          Games Hub <span className="font-display font-normal text-[#D6453A]">趣味游戏</span>
        </h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          Reinforce Hanzi recognition, grammar word order, and reading speed through playful challenges.
        </p>
      </div>

      <QuickLookupStrip compact />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {games.map((g) => {
          const Icon = g.icon;
          return (
            <motion.button
              key={g.id}
              type="button"
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => setActiveGame(g.id)}
              className="text-left p-6 rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] hover:border-[#D6453A]/50 shadow-xs hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${g.accent}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="font-hanzi text-xs font-bold text-[#78716C] dark:text-[#A8A29E]">
                    {g.zh}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
                  {g.title}
                </h2>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-2 leading-relaxed">
                  {g.desc}
                </p>
              </div>

              <div className="mt-6 pt-3.5 border-t border-[#EFEAE1] dark:border-[#2A2A34] flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1 text-[#2A7B6F] dark:text-[#34D399]">
                  <Sparkles className="w-3.5 h-3.5" /> {g.badge}
                </span>
                <span className="inline-flex items-center gap-1 text-[#D6453A] dark:text-[#F87171]">
                  <Gamepad2 className="w-3.5 h-3.5" /> Play
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

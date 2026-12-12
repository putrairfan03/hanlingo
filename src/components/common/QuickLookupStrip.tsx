import React, { useState } from 'react';
import { BookOpen, PenTool, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface QuickLookupStripProps {
  compact?: boolean;
}

/**
 * Reusable inline Mandarin Dictionary + Any-Hanzi Stroke Tutorial launcher bar.
 * Placed on Home, Games, Quizzes, and Stories so learners can look up any word
 * or practice writing any Hanzi without leaving their current session.
 */
export const QuickLookupStrip: React.FC<QuickLookupStripProps> = ({ compact = false }) => {
  const { openDictionary, openHanziGuide } = useApp();
  const [dictInput, setDictInput] = useState('');
  const [hanziInput, setHanziInput] = useState('');

  const handleDictSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    openDictionary(dictInput.trim());
  };

  const handleHanziSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    openHanziGuide(hanziInput.trim() || '学');
  };

  return (
    <section
      className={`rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] shadow-xs ${
        compact ? 'p-3.5 sm:p-4' : 'p-5'
      }`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Instant Dictionary Search */}
        <form onSubmit={handleDictSubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#D6453A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={dictInput}
              onChange={(e) => setDictInput(e.target.value)}
              placeholder="Dictionary: type Hanzi (你好) or Pinyin (nihao)..."
              className="w-full pl-9 pr-3 py-2.5 rounded-2xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] text-xs sm:text-sm text-[#1C1917] dark:text-[#F5F2EB] placeholder:text-[#A8A29E] focus:outline-none focus:ring-2 focus:ring-[#D6453A]/35"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-[#D6453A] hover:bg-[#B7352B] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dictionary</span>
          </button>
        </form>

        {/* Any-Hanzi Stroke Tutorial */}
        <form onSubmit={handleHanziSubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <PenTool className="w-4 h-4 text-[#2A7B6F] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={hanziInput}
              onChange={(e) => setHanziInput(e.target.value)}
              placeholder="Hanzi Guide: type any character (e.g. 龙, 梦想)..."
              className="w-full pl-9 pr-3 py-2.5 rounded-2xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] font-hanzi text-xs sm:text-sm text-[#1C1917] dark:text-[#F5F2EB] placeholder:font-sans placeholder:text-[#A8A29E] focus:outline-none focus:ring-2 focus:ring-[#2A7B6F]/35"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-[#2A7B6F] hover:bg-[#1F6056] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <PenTool className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Write Guide</span>
          </button>
        </form>
      </div>
    </section>
  );
};

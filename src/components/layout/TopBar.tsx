import React, { useState } from 'react';
import { BookOpen, Flame, Moon, Palette, PenTool, Sparkles, Sun, Volume2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HskFilter } from '../../types/mandarin';
import { VoiceStudioPopover } from '../audio/VoiceStudioPopover';

const HSK_OPTIONS: Array<{ value: HskFilter; label: string; shortLabel: string }> = [
  { value: 'all', label: 'All', shortLabel: 'All' },
  { value: 1, label: 'HSK 1', shortLabel: '1' },
  { value: 2, label: 'HSK 2', shortLabel: '2' },
  { value: 3, label: 'HSK 3', shortLabel: '3' },
  { value: 4, label: 'HSK 4', shortLabel: '4' },
  { value: 5, label: 'HSK 5', shortLabel: '5' },
  { value: 6, label: 'HSK 6', shortLabel: '6' },
  { value: '7-9', label: 'HSK 7–9', shortLabel: '7–9' },
];

export const TopBar: React.FC = () => {
  const {
    state,
    speechStatus,
    setHskFilter,
    toggleToneColors,
    toggleDarkMode,
    openDictionary,
    openHanziGuide,
  } = useApp();
  const [voiceOpen, setVoiceOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E2D8] dark:border-[#2A2A34] bg-[#FAF7F2]/90 dark:bg-[#141418]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Mobile brand mark + HSK Level Toggle */}
        <div className="flex items-center gap-3">
          <div className="flex lg:hidden items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#D6453A] text-white font-display text-lg flex items-center justify-center shadow-sm">
              汉
            </div>
            <span className="font-extrabold text-base tracking-tight text-[#1C1917] dark:text-[#F5F2EB] hidden sm:inline">
              HànLingo
            </span>
          </div>

          {/* HSK 1–9 Level Segmented Control */}
          <div
            className="inline-flex items-center p-1 rounded-xl bg-[#EFEAE1] dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] overflow-x-auto max-w-[200px] sm:max-w-none"
            role="group"
            aria-label="HSK Level Filter"
          >
            {HSK_OPTIONS.map((opt) => {
              const active = state.hskFilter === opt.value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => setHskFilter(opt.value)}
                  className={`shrink-0 px-2 xl:px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#2B2B35] text-[#D6453A] dark:text-[#F87171] shadow-sm'
                      : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F2EB]'
                  }`}
                >
                  <span className="hidden 2xl:inline">{opt.label}</span>
                  <span className="2xl:hidden">{opt.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Controls & Gamification Status */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Quick Dictionary Button */}
          <button
            type="button"
            onClick={() => openDictionary()}
            title="Instant Mandarin Dictionary (Hanzi or Pinyin)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-[#D6453A] dark:text-[#F87171] hover:border-[#D6453A]/60 text-xs font-bold transition-all cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Dict</span>
          </button>

          {/* Quick Any-Hanzi Stroke Guide Button */}
          <button
            type="button"
            onClick={() => openHanziGuide()}
            title="Type any Hanzi for stroke-order tutorial"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-[#2A7B6F] dark:text-[#34D399] hover:border-[#2A7B6F]/60 text-xs font-bold transition-all cursor-pointer"
          >
            <PenTool className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Write</span>
          </button>

          {/* Voice & Pace Studio Popover Trigger */}
          <div className="relative">
            <button
              type="button"
              data-voice-trigger="true"
              onClick={() => setVoiceOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                voiceOpen || speechStatus.isSpeaking
                  ? 'border-[#D6453A] bg-[#D6453A]/10 text-[#D6453A] dark:text-[#F87171]'
                  : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-[#1C1917] dark:text-[#F5F2EB] hover:border-[#D6453A]/50'
              }`}
              title="Voice & Pace Studio"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Voice</span>
              <span className="hidden md:inline text-[10px] font-bold opacity-75 tabular-nums">
                {state.audioPrefs.rate.toFixed(2)}x
              </span>
            </button>
            <VoiceStudioPopover open={voiceOpen} onClose={() => setVoiceOpen(false)} />
          </div>

          {/* Tone Colors Toggle */}
          <button
            type="button"
            onClick={toggleToneColors}
            title="Toggle Pinyin Tone Color-Coding"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
              state.toneColorsEnabled
                ? 'border-[#2A7B6F]/40 bg-[#2A7B6F]/10 text-[#2A7B6F] dark:text-[#34D399]'
                : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-[#57534E] dark:text-[#A8A29E]'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Tones</span>
          </button>

          {/* Daily Streak Badge */}
          <div
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#D99B26]/12 dark:bg-[#D99B26]/18 border border-[#D99B26]/25 text-[#B4780E] dark:text-[#FBBF24] text-xs font-bold tabular-nums"
            title="Daily Learning Streak"
          >
            <Flame className="w-3.5 h-3.5 fill-current" />
            <span>{state.streak}</span>
          </div>

          {/* Total XP Badge */}
          <div
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#2A7B6F]/10 dark:bg-[#2A7B6F]/20 border border-[#2A7B6F]/25 text-[#2A7B6F] dark:text-[#34D399] text-xs font-bold tabular-nums"
            title="Total Experience Points"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{state.xp} XP</span>
          </div>

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={state.darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-[#57534E] dark:text-[#F5F2EB] hover:border-[#D6453A]/50 transition-colors cursor-pointer"
          >
            {state.darkMode ? <Sun className="w-4 h-4 text-[#FBBF24]" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};

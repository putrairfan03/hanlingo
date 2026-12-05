import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Gamepad2,
  GraduationCap,
  Home,
  Layers,
  PenTool,
  ScrollText,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppView } from '../../types/mandarin';
import { MascotImage } from '../common/MascotImage';
import { MASCOT_PHRASES } from '../../data/mascotPhrases';
import { speechEngine } from '../../utils/speechEngine';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
}

export const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  zh: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Home', zh: '主页', icon: Home },
  { id: 'vocab', label: 'Vocabulary', zh: '词汇', icon: BookOpen },
  { id: 'flashcards', label: 'Flashcards', zh: '闪卡', icon: Layers },
  { id: 'quiz', label: 'Quizzes', zh: '测验', icon: GraduationCap },
  { id: 'stories', label: 'Stories', zh: '故事', icon: ScrollText },
  { id: 'writing', label: 'Writing Studio', zh: '汉字', icon: PenTool },
  { id: 'games', label: 'Games Hub', zh: '游戏', icon: Gamepad2 },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeView, onSelectView }) => {
  const { state } = useApp();
  const [buddyBounce, setBuddyBounce] = useState(0);
  const [phraseIdx, setPhraseIdx] = useState(0);

  const goalPct = Math.min(100, Math.round((state.dailyXp / state.dailyGoalXp) * 100));

  const handleBuddyClick = () => {
    const nextIdx = (phraseIdx + 1) % MASCOT_PHRASES.length;
    setPhraseIdx(nextIdx);
    setBuddyBounce((b) => b + 1);
    speechEngine.speak(MASCOT_PHRASES[nextIdx].hanzi);
  };

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[#E7E2D8] dark:border-[#2A2A34] bg-white dark:bg-[#191920] z-40">
      {/* Brand Header */}
      <div className="px-6 pt-6 pb-5 border-b border-[#EFEAE1] dark:border-[#262630]">
        <button
          type="button"
          onClick={() => onSelectView('dashboard')}
          className="flex items-center gap-3 text-left group cursor-pointer"
        >
          <div className="w-11 h-11 rounded-xl bg-[#D6453A] text-white font-display text-2xl flex items-center justify-center shadow-md shadow-[#D6453A]/20 group-hover:scale-105 transition-transform">
            汉
          </div>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-extrabold tracking-tight text-[#1C1917] dark:text-[#F5F2EB]">
                HànLingo
              </span>
              <span className="font-display text-base text-[#D6453A] dark:text-[#F87171]">
                汉乐
              </span>
            </div>
            <div className="text-[11px] font-semibold text-[#57534E] dark:text-[#A8A29E] tracking-wide">
              HSK 3.0 · Level 1 &amp; 2
            </div>
          </div>
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#D6453A]/10 dark:bg-[#D6453A]/18 text-[#D6453A] dark:text-[#F87171] shadow-xs'
                  : 'text-[#57534E] dark:text-[#A8A29E] hover:bg-[#FAF7F2] dark:hover:bg-[#23232C] hover:text-[#1C1917] dark:hover:text-[#F5F2EB]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              <span
                className={`font-hanzi text-xs ${
                  active ? 'text-[#D6453A]/80 dark:text-[#F87171]/90' : 'opacity-55'
                }`}
              >
                {item.zh}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bottom: Compact Clickable Sidebar Buddy (小乐老师) + Daily Goal Bar */}
      <div className="p-4 border-t border-[#EFEAE1] dark:border-[#262630] space-y-3">
        {/* 小乐老师 Buddy Card */}
        <motion.button
          key={buddyBounce}
          type="button"
          onClick={handleBuddyClick}
          initial={{ scale: 1 }}
          animate={buddyBounce > 0 ? { scale: [1, 1.04, 0.98, 1] } : { scale: 1 }}
          transition={{ duration: 0.35 }}
          className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-gradient-to-br from-[#FFF4EC] via-[#FAF7F2] to-[#EBF6F3] dark:from-[#262022] dark:via-[#202028] dark:to-[#1B2826] border border-[#E7E2D8] dark:border-[#2E2E38] hover:border-[#D6453A]/45 transition-all text-left group cursor-pointer"
          title="Click 小乐老师 for an encouraging Mandarin phrase"
        >
          <div className="w-12 h-12 rounded-xl overflow-hidden border border-white/80 dark:border-[#343440] shadow-xs shrink-0 bg-white dark:bg-[#141418]">
            <MascotImage className="w-full h-full" alt="小乐老师 buddy" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="font-hanzi text-xs font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                小乐老师
              </span>
              <Volume2 className="w-3.5 h-3.5 text-[#D6453A] dark:text-[#F87171] opacity-75 group-hover:opacity-100" />
            </div>
            <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] truncate font-hanzi mt-0.5">
              {MASCOT_PHRASES[phraseIdx].hanzi}
            </p>
            <span className="text-[10px] font-semibold text-[#2A7B6F] dark:text-[#34D399]">
              Tap to hear cheer
            </span>
          </div>
        </motion.button>

        {/* Daily Goal Progress Bar */}
        <div className="p-3 rounded-2xl bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38]">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-bold text-[#1C1917] dark:text-[#F5F2EB]">Daily Goal</span>
            <span className="font-bold tabular-nums text-[#2A7B6F] dark:text-[#34D399]">
              {state.dailyXp}/{state.dailyGoalXp} XP
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#E7E2D8] dark:bg-[#2A2A34] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2A7B6F] to-[#D99B26] transition-all duration-500"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>
      </div>
    </aside>
  );
};

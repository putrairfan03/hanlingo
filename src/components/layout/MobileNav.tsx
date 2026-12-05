import React from 'react';
import { AppView } from '../../types/mandarin';
import { NAV_ITEMS } from './Sidebar';

interface MobileNavProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({ activeView, onSelectView }) => {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#E7E2D8] dark:border-[#2A2A34] bg-white/95 dark:bg-[#191920]/95 backdrop-blur-md"
    >
      <div className="flex items-center justify-around px-1 py-1.5 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`flex flex-col items-center justify-center min-w-[50px] py-1 px-1.5 rounded-xl transition-colors cursor-pointer ${
                active
                  ? 'text-[#D6453A] dark:text-[#F87171]'
                  : 'text-[#78716C] dark:text-[#A8A29E]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold mt-0.5 leading-none">
                {item.label.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Square } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { speechEngine } from '../../utils/speechEngine';
import { MascotImage } from '../common/MascotImage';

export const SpeakingIndicatorPill: React.FC = () => {
  const { speechStatus } = useApp();

  return (
    <AnimatePresence>
      {speechStatus.isSpeaking && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 flex items-center gap-3 pl-2 pr-3 py-2 rounded-full bg-white/95 dark:bg-[#1E1E24]/95 backdrop-blur-md border border-[#E7E2D8] dark:border-[#343440] shadow-2xl shadow-black/15 max-w-[92vw] sm:max-w-[380px]"
        >
          {/* Circular mini mascot avatar */}
          <div className="relative w-10 h-10 rounded-full overflow-hidden ring-2 ring-[#D6453A]/70 shrink-0 bg-[#FAF7F2] dark:bg-[#141418]">
            <MascotImage className="w-full h-full" alt="小乐 speaking" />
          </div>

          {/* Animated waveform bars */}
          <div className="flex items-end gap-[3px] h-4 shrink-0 px-0.5" aria-hidden="true">
            <span className="w-[3px] h-full rounded-full bg-[#D6453A] wave-bar" style={{ animationDelay: '0ms' }} />
            <span className="w-[3px] h-full rounded-full bg-[#2A7B6F] wave-bar" style={{ animationDelay: '160ms' }} />
            <span className="w-[3px] h-full rounded-full bg-[#D99B26] wave-bar" style={{ animationDelay: '320ms' }} />
            <span className="w-[3px] h-full rounded-full bg-[#D6453A] wave-bar" style={{ animationDelay: '90ms' }} />
          </div>

          {/* Currently spoken Mandarin text */}
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
              小乐 Speaking
            </div>
            <div className="text-xs font-hanzi font-medium text-[#1C1917] dark:text-[#F5F2EB] truncate">
              {speechStatus.currentText}
            </div>
          </div>

          {/* Stop Button */}
          <button
            type="button"
            onClick={() => speechEngine.stop()}
            aria-label="Stop Mandarin playback"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-[#D6453A]/10 hover:bg-[#D6453A] text-[#D6453A] hover:text-white dark:bg-[#D6453A]/20 dark:text-[#F87171] dark:hover:bg-[#D6453A] dark:hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            Stop
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

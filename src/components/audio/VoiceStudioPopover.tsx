import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, Sparkles, SlidersHorizontal, Play, Square, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RankedVoice, speechEngine } from '../../utils/speechEngine';
import { WARM_VOICE_TEST_SENTENCE } from '../../data/mascotPhrases';

interface VoiceStudioPopoverProps {
  open: boolean;
  onClose: () => void;
}

export const VoiceStudioPopover: React.FC<VoiceStudioPopoverProps> = ({ open, onClose }) => {
  const { state, speechStatus, updateAudioPrefs } = useApp();
  const [voices, setVoices] = useState<RankedVoice[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadVoices = () => {
      setVoices(speechEngine.getRankedMandarinVoices());
    };
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        const target = e.target as HTMLElement;
        if (!target.closest('[data-voice-trigger="true"]')) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [open, onClose]);

  const handleTest = () => {
    if (speechStatus.isSpeaking) {
      speechEngine.stop();
    } else {
      speechEngine.speak(WARM_VOICE_TEST_SENTENCE.hanzi);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          initial={{ opacity: 0, y: -8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.97 }}
          transition={{ duration: 0.18 }}
          className="absolute right-0 top-full mt-2.5 w-[330px] sm:w-[360px] rounded-2xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] shadow-xl shadow-black/10 dark:shadow-black/40 p-5 z-50"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#D6453A]/10 dark:bg-[#D6453A]/20 text-[#D6453A] dark:text-[#F87171] flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                  Voice &amp; Pace Studio
                </h3>
                <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                  Expressive &amp; soulful Mandarin speech
                </p>
              </div>
            </div>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#2A7B6F]/10 text-[#2A7B6F] dark:text-[#34D399]">
              zh-CN
            </span>
          </div>

          {/* Voice Selector */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] mb-1.5">
              Mandarin Voice (Neural-Ranked)
            </label>
            <select
              value={state.audioPrefs.voiceURI}
              onChange={(e) => updateAudioPrefs({ voiceURI: e.target.value })}
              className="w-full rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] px-3 py-2 text-xs font-medium text-[#1C1917] dark:text-[#F5F2EB] focus:outline-none focus:ring-2 focus:ring-[#2A7B6F]/40"
            >
              <option value="">
                Auto Best Neural Voice{voices[0] ? ` — ${voices[0].label}` : ''}
              </option>
              {voices.map((v) => (
                <option key={v.voice.voiceURI} value={v.voice.voiceURI}>
                  {v.label}
                </option>
              ))}
            </select>
            {voices.length === 0 && (
              <p className="mt-1.5 text-[11px] text-[#D99B26]">
                System voices will load automatically when supported by your browser.
              </p>
            )}
          </div>

          {/* Reading Speed Slider */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E]">
                Reading Speed
              </label>
              <span className="text-xs font-bold tabular-nums text-[#D6453A] dark:text-[#F87171]">
                {state.audioPrefs.rate.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.0}
              step={0.02}
              value={state.audioPrefs.rate}
              onChange={(e) => updateAudioPrefs({ rate: parseFloat(e.target.value) })}
              className="w-full accent-[#D6453A] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-[#78716C] dark:text-[#A8A29E] mt-0.5">
              <span>0.50x Gentle</span>
              <button
                type="button"
                onClick={() => updateAudioPrefs({ rate: 0.74 })}
                className="underline decoration-dotted hover:text-[#D6453A] cursor-pointer"
              >
                0.74x Soulful Default
              </button>
              <span>1.00x Natural</span>
            </div>
          </div>

          {/* Soulful Storytelling Pacing Toggle */}
          <button
            type="button"
            onClick={() => updateAudioPrefs({ soulfulMode: !state.audioPrefs.soulfulMode })}
            className="w-full flex items-start justify-between gap-3 p-3 rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] hover:border-[#2A7B6F]/50 transition-colors text-left mb-4 cursor-pointer"
          >
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#D99B26] mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                  Soulful Storytelling Pacing
                </div>
                <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] leading-relaxed mt-0.5">
                  Natural breathing pauses (270–480ms) at Chinese punctuation with warm pitch inflection.
                </p>
              </div>
            </div>
            <div
              className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 mt-0.5 ${
                state.audioPrefs.soulfulMode
                  ? 'bg-[#2A7B6F]'
                  : 'bg-[#D6D3CD] dark:bg-[#3A3A46]'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow transition-transform flex items-center justify-center ${
                  state.audioPrefs.soulfulMode ? 'translate-x-4' : 'translate-x-0'
                }`}
              >
                {state.audioPrefs.soulfulMode && <Check className="w-2.5 h-2.5 text-[#2A7B6F]" />}
              </div>
            </div>
          </button>

          {/* Test Warm Sample Button */}
          <button
            type="button"
            onClick={handleTest}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-xs text-white bg-[#D6453A] hover:bg-[#B7352B] active:scale-[0.99] transition-all shadow-sm cursor-pointer"
          >
            {speechStatus.isSpeaking ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop Sample Playback
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Test Warm Sample Sentence
              </>
            )}
          </button>

          <p className="mt-2.5 text-[11px] text-center text-[#57534E] dark:text-[#A8A29E] font-hanzi">
            “{WARM_VOICE_TEST_SENTENCE.hanzi}”
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

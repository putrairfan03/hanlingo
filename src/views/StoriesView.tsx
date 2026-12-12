import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpenText,
  CheckCircle2,
  Clock,
  Languages,
  PenTool,
  Play,
  Snail,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GRADED_STORIES } from '../data/stories';
import { GradedStory, StoryToken } from '../types/mandarin';
import { speechEngine } from '../utils/speechEngine';
import { formatHskLabel, getHskBadgeClass } from '../utils/hskMeta';
import { TonePinyin } from '../components/common/TonePinyin';
import { QuickLookupStrip } from '../components/common/QuickLookupStrip';

export const StoriesView: React.FC = () => {
  const { state, speechStatus, markStoryCompleted, openHanziGuide } = useApp();
  const [activeStory, setActiveStory] = useState<GradedStory | null>(null);
  const [showRuby, setShowRuby] = useState(true);
  const [showEnglish, setShowEnglish] = useState(false);
  const [selectedToken, setSelectedToken] = useState<StoryToken | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checkedQuiz, setCheckedQuiz] = useState(false);

  const visibleStories = useMemo(
    () =>
      GRADED_STORIES.filter((s) =>
        state.hskFilter === 'all' ? true : s.hskLevel === state.hskFilter
      ),
    [state.hskFilter]
  );

  const openStory = (story: GradedStory) => {
    speechEngine.stop();
    setActiveStory(story);
    setSelectedToken(null);
    setAnswers({});
    setCheckedQuiz(false);
  };

  const handleListenFullStory = (slow = false) => {
    if (!activeStory) return;
    if (speechStatus.isSpeaking && speechStatus.activeParagraphIndex !== null) {
      speechEngine.stop();
      return;
    }
    const paragraphTexts = activeStory.paragraphs.map((p) =>
      p.tokens.map((t) => t.hanzi).join('')
    );
    speechEngine.speakStory(paragraphTexts, undefined, { slow });
  };

  const handleGradeComprehension = () => {
    if (!activeStory) return;
    setCheckedQuiz(true);
    const allRight = activeStory.questions.every(
      (q) => answers[q.id] === q.correctIndex
    );
    if (allRight) {
      markStoryCompleted(activeStory.id);
    }
  };

  // Story Library List
  if (!activeStory) {
    return (
      <div className="space-y-6 pb-8">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
            Interactive Reading Practice · Click Any Word
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB] mt-0.5">
            Graded Short Stories <span className="font-display font-normal text-[#D6453A]">分级故事</span>
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            {GRADED_STORIES.length} authentic HSK 3.0 (Levels 1–9) graded stories &amp; essays with tap-to-define popovers and soulful narration.
          </p>
        </div>

        <QuickLookupStrip compact />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleStories.map((story) => {
            const done = state.completedStoryIds.includes(story.id);
            return (
              <motion.button
                key={story.id}
                type="button"
                whileHover={{ y: -3 }}
                onClick={() => openStory(story)}
                className="text-left p-5 rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] hover:border-[#D6453A]/50 shadow-xs hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${getHskBadgeClass(
                        story.hskLevel
                      )}`}
                    >
                      {formatHskLabel(story.hskLevel)}
                    </span>
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-[#78716C] dark:text-[#A8A29E]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {story.readTimeMin}m
                      </span>
                      {done && (
                        <CheckCircle2 className="w-4 h-4 text-[#2A7B6F] dark:text-[#34D399]" />
                      )}
                    </div>
                  </div>

                  <h2 className="font-hanzi text-xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                    {story.title}
                  </h2>
                  <p className="text-xs font-semibold mt-0.5">
                    <TonePinyin pinyin={story.titlePinyin} />
                  </p>
                  <p className="text-sm font-bold text-[#1C1917] dark:text-[#F5F2EB] mt-1.5">
                    {story.titleEnglish}
                  </p>
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1.5 leading-relaxed">
                    {story.summary}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#EFEAE1] dark:border-[#2A2A34] flex items-center justify-between text-xs font-bold">
                  <span className="text-[#78716C] dark:text-[#A8A29E]">{story.topic}</span>
                  <span className="text-[#D6453A] dark:text-[#F87171]">Read Story →</span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  }

  const isNarratingThisStory =
    speechStatus.isSpeaking && speechStatus.activeParagraphIndex !== null;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* Back + Reader Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            speechEngine.stop();
            setActiveStory(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#57534E] dark:text-[#A8A29E] hover:text-[#D6453A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> All Stories
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRuby((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
              showRuby
                ? 'border-[#2A7B6F] bg-[#2A7B6F]/10 text-[#2A7B6F] dark:text-[#34D399]'
                : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-[#57534E]'
            }`}
          >
            <BookOpenText className="w-3.5 h-3.5" /> Pinyin
          </button>

          <button
            type="button"
            onClick={() => setShowEnglish((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
              showEnglish
                ? 'border-[#2A7B6F] bg-[#2A7B6F]/10 text-[#2A7B6F] dark:text-[#34D399]'
                : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-[#57534E]'
            }`}
          >
            <Languages className="w-3.5 h-3.5" /> English
          </button>

          <button
            type="button"
            onClick={() => handleListenFullStory(false)}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl font-bold text-xs text-white transition-all cursor-pointer shadow-xs ${
              isNarratingThisStory
                ? 'bg-[#1C1917] dark:bg-[#D6453A]'
                : 'bg-[#D6453A] hover:bg-[#B7352B]'
            }`}
          >
            {isNarratingThisStory ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" /> Stop Narration
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" /> Listen Full Story
              </>
            )}
          </button>

          {!isNarratingThisStory && (
            <button
              type="button"
              onClick={() => handleListenFullStory(true)}
              title="Slow shadow-reading narration"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#2A7B6F]/40 bg-[#2A7B6F]/10 hover:bg-[#2A7B6F] text-[#2A7B6F] hover:text-white dark:text-[#34D399] dark:hover:text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Snail className="w-3.5 h-3.5" /> Slow Read
            </button>
          )}
        </div>
      </div>

      {/* Story Editorial Sheet */}
      <article className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-6 sm:p-9 shadow-xs space-y-6">
        <header className="border-b border-[#EFEAE1] dark:border-[#2A2A34] pb-5">
          <span
            className={`inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full mb-2 ${getHskBadgeClass(
              activeStory.hskLevel
            )}`}
          >
            {formatHskLabel(activeStory.hskLevel)} · {activeStory.topic}
          </span>
          <h1 className="font-hanzi text-2xl sm:text-3xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
            {activeStory.title}
          </h1>
          <p className="text-sm font-semibold mt-1">
            <TonePinyin pinyin={activeStory.titlePinyin} />
          </p>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            {activeStory.titleEnglish} · <span className="italic">Tap any word for instant audio &amp; meaning</span>
          </p>
        </header>

        {/* Paragraphs */}
        <div className="space-y-5">
          {activeStory.paragraphs.map((para, pIdx) => {
            const isHighlighted = speechStatus.activeParagraphIndex === pIdx;
            const fullParaText = para.tokens.map((t) => t.hanzi).join('');
            return (
              <div
                key={para.id}
                className={`p-4 rounded-2xl transition-all border ${
                  isHighlighted
                    ? 'bg-[#D99B26]/10 dark:bg-[#D99B26]/15 border-[#D99B26]/50 shadow-xs'
                    : 'bg-[#FAF7F2]/60 dark:bg-[#141418]/60 border-transparent'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-hanzi text-xl sm:text-2xl leading-[2.45] text-[#1C1917] dark:text-[#F5F2EB] flex-1">
                    {para.tokens.map((tok, tIdx) => {
                      if (tok.isPunctuation) {
                        return (
                          <span key={tIdx} className="select-none">
                            {tok.hanzi}
                          </span>
                        );
                      }
                      const isSelected =
                        selectedToken?.hanzi === tok.hanzi &&
                        selectedToken?.pinyin === tok.pinyin;
                      return (
                        <button
                          key={tIdx}
                          type="button"
                          onClick={() => {
                            setSelectedToken(tok);
                            speechEngine.speak(tok.hanzi);
                          }}
                          className={`inline-block mx-[1px] px-1 rounded-lg transition-colors cursor-pointer align-baseline ${
                            isSelected
                              ? 'bg-[#D6453A]/15 text-[#D6453A] dark:text-[#F87171]'
                              : 'hover:bg-[#2A7B6F]/12'
                          }`}
                        >
                          {showRuby ? (
                            <ruby>
                              {tok.hanzi}
                              <rt>
                                <TonePinyin pinyin={tok.pinyin} />
                              </rt>
                            </ruby>
                          ) : (
                            tok.hanzi
                          )}
                        </button>
                      );
                    })}
                  </p>

                  <button
                    type="button"
                    onClick={() => speechEngine.speak(fullParaText)}
                    title="Listen to this paragraph"
                    className="p-2 rounded-xl text-[#2A7B6F] dark:text-[#34D399] hover:bg-[#2A7B6F]/15 shrink-0 mt-1 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                {showEnglish && (
                  <p className="mt-2 pt-2 border-t border-[#E7E2D8] dark:border-[#2A2A34] text-xs sm:text-sm text-[#57534E] dark:text-[#A8A29E]">
                    {para.english}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </article>

      {/* Cultural & Grammar Spotlight */}
      {activeStory.culturalNote && (
        <section className="rounded-3xl border border-[#D99B26]/35 bg-gradient-to-br from-[#FFF9EE] via-[#FAF7F2] to-[#FFF4EC] dark:from-[#26211A] dark:via-[#1E1E24] dark:to-[#241D1D] p-5 sm:p-6 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#D99B26]/18 text-[#B4780E] dark:text-[#FBBF24] flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
                {activeStory.culturalNote.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#D6D3CD] mt-1 leading-relaxed">
                {activeStory.culturalNote.body}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Floating Word Popover Card */}
      <AnimatePresence>
        {selectedToken && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-20 lg:bottom-6 left-4 lg:left-72 z-40 max-w-xs w-[calc(100%-2rem)] rounded-2xl border border-[#E7E2D8] dark:border-[#343440] bg-white dark:bg-[#1E1E24] shadow-2xl p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-hanzi text-2xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                    {selectedToken.hanzi}
                  </span>
                  <TonePinyin pinyin={selectedToken.pinyin} className="text-sm font-bold" />
                </div>
                <p className="text-sm font-semibold text-[#57534E] dark:text-[#A8A29E] mt-1">
                  {selectedToken.english}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openHanziGuide(selectedToken.hanzi)}
                  className="p-2 rounded-xl bg-[#2A7B6F]/10 text-[#2A7B6F] dark:text-[#34D399] hover:bg-[#2A7B6F] hover:text-white transition-colors cursor-pointer"
                  aria-label="Practice writing this word"
                  title="Stroke tutorial for this word"
                >
                  <PenTool className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => speechEngine.speak(selectedToken.hanzi)}
                  className="p-2 rounded-xl bg-[#D6453A]/10 text-[#D6453A] dark:text-[#F87171] hover:bg-[#D6453A] hover:text-white transition-colors cursor-pointer"
                  aria-label="Replay word audio"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedToken(null)}
                  className="p-2 rounded-xl text-[#78716C] hover:bg-[#FAF7F2] dark:hover:bg-[#2A2A34] cursor-pointer"
                  aria-label="Close definition popover"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Comprehension Questions */}
      <section className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-6 sm:p-7 space-y-5">
        <div>
          <h2 className="text-lg font-extrabold text-[#1C1917] dark:text-[#F5F2EB]">
            Comprehension Check
          </h2>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
            Answer correctly to complete this story and earn +25 XP.
          </p>
        </div>

        <div className="space-y-5">
          {activeStory.questions.map((q, idx) => {
            const chosen = answers[q.id];
            return (
              <div key={q.id} className="space-y-2.5">
                <p className="text-sm font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                  {idx + 1}. {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const isPicked = chosen === oIdx;
                    let cls =
                      'border-[#E7E2D8] dark:border-[#2E2E38] bg-[#FAF7F2] dark:bg-[#141418] text-[#1C1917] dark:text-[#F5F2EB]';
                    if (checkedQuiz) {
                      if (oIdx === q.correctIndex)
                        cls = 'border-[#2A7B6F] bg-[#2A7B6F]/12 text-[#2A7B6F] dark:text-[#34D399]';
                      else if (isPicked)
                        cls = 'border-[#D6453A] bg-[#D6453A]/12 text-[#D6453A]';
                    } else if (isPicked) {
                      cls = 'border-[#D6453A] bg-[#D6453A]/10 text-[#D6453A] dark:text-[#F87171]';
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => {
                          if (!checkedQuiz) {
                            setAnswers((prev) => ({ ...prev, [q.id]: oIdx }));
                          }
                        }}
                        className={`px-4 py-3 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {checkedQuiz && (
                  <p className="text-xs text-[#2A7B6F] dark:text-[#34D399] font-medium">
                    💡 {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2">
          {checkedQuiz ? (
            <div className="text-sm font-extrabold text-[#2A7B6F] dark:text-[#34D399]">
              {activeStory.questions.every((q) => answers[q.id] === q.correctIndex)
                ? '✓ Story Completed! +25 XP awarded!'
                : 'Review the explanations above and try again!'}
            </div>
          ) : (
            <span className="text-xs text-[#78716C]">Select an answer for each question</span>
          )}

          {!checkedQuiz ? (
            <button
              type="button"
              disabled={Object.keys(answers).length < activeStory.questions.length}
              onClick={handleGradeComprehension}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                Object.keys(answers).length >= activeStory.questions.length
                  ? 'bg-[#2A7B6F] hover:bg-[#1F6056] text-white'
                  : 'bg-[#E7E2D8] dark:bg-[#2A2A34] text-[#78716C] cursor-not-allowed'
              }`}
            >
              Check Answers
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setCheckedQuiz(false);
              }}
              className="px-4 py-2 rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] text-xs font-bold text-[#1C1917] dark:text-[#F5F2EB] cursor-pointer"
            >
              Retry Questions
            </button>
          )}
        </div>
      </section>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Library,
  Loader2,
  Search,
  Snail,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VOCABULARY, VOCAB_TOPICS } from '../data/vocabulary';
import { VocabTopic } from '../types/mandarin';
import { speechEngine } from '../utils/speechEngine';
import { formatHskLabel, getHskBadgeClass } from '../utils/hskMeta';
import { useOfficialHskLexicon } from '../utils/hskLexicon';
import { TonePinyin } from '../components/common/TonePinyin';

type StatusFilter = 'all' | 'learned' | 'unlearned';
type CatalogMode = 'curated' | 'official';

const PAGE_SIZE = 36;

export const VocabView: React.FC = () => {
  const { state, toggleLearnedWord, openDictionary, openHanziGuide } = useApp();
  const [catalogMode, setCatalogMode] = useState<CatalogMode>('curated');
  const [search, setSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<'all' | VocabTopic>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);

  const {
    words: officialWords,
    loading: loadingOfficial,
    error: officialError,
  } = useOfficialHskLexicon(catalogMode === 'official');

  const sourceWords = catalogMode === 'official' ? officialWords : VOCABULARY;

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceWords.filter((word) => {
      if (state.hskFilter !== 'all' && word.hskLevel !== state.hskFilter) return false;
      if (catalogMode === 'curated' && selectedTopic !== 'all' && word.topic !== selectedTopic) {
        return false;
      }
      const isLearned = state.learnedWordIds.includes(word.id);
      if (statusFilter === 'learned' && !isLearned) return false;
      if (statusFilter === 'unlearned' && isLearned) return false;
      if (!q) return true;
      return (
        word.hanzi.includes(q) ||
        (word.traditional ? word.traditional.includes(q) : false) ||
        word.pinyinPlain.toLowerCase().includes(q) ||
        word.pinyin.toLowerCase().includes(q) ||
        word.meaning.toLowerCase().includes(q)
      );
    });
  }, [sourceWords, search, selectedTopic, statusFilter, state.hskFilter, state.learnedWordIds, catalogMode]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setPage(1);
  }, [catalogMode, search, selectedTopic, statusFilter, state.hskFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredWords.length / PAGE_SIZE));
  const pagedWords = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredWords.slice(start, start + PAGE_SIZE);
  }, [filteredWords, page]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header + Catalog Mode Switch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#2A7B6F] dark:text-[#34D399]">
            Official HSK 3.0 (2025/2026) · Levels 1–9
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] dark:text-[#F5F2EB] mt-0.5">
            Vocabulary Explorer <span className="font-display font-normal text-[#D6453A]">词汇库</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Curated vs Full Official Lexicon Switch */}
          <div className="inline-flex p-1 rounded-2xl bg-[#EFEAE1] dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38]">
            <button
              type="button"
              onClick={() => setCatalogMode('curated')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                catalogMode === 'curated'
                  ? 'bg-white dark:bg-[#2B2B35] text-[#D6453A] dark:text-[#F87171] shadow-xs'
                  : 'text-[#57534E] dark:text-[#A8A29E]'
              }`}
            >
              <BookMarked className="w-3.5 h-3.5" />
              Curated Lessons ({VOCABULARY.length})
            </button>
            <button
              type="button"
              onClick={() => setCatalogMode('official')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                catalogMode === 'official'
                  ? 'bg-white dark:bg-[#2B2B35] text-[#2A7B6F] dark:text-[#34D399] shadow-xs'
                  : 'text-[#57534E] dark:text-[#A8A29E]'
              }`}
            >
              <Library className="w-3.5 h-3.5" />
              Full Official HSK 3.0 (10,898)
            </button>
          </div>

          <div className="text-xs font-bold text-[#57534E] dark:text-[#A8A29E] px-3.5 py-2 rounded-xl bg-white dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] tabular-nums">
            Showing <span className="text-[#D6453A] dark:text-[#F87171]">{filteredWords.length.toLocaleString()}</span> words
          </div>
        </div>
      </div>

      {/* Search + Status Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Simplified/Traditional Hanzi (手机 / 手機), pinyin (shouji), or English..."
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-sm text-[#1C1917] dark:text-[#F5F2EB] placeholder:text-[#A8A29E] focus:outline-none focus:ring-2 focus:ring-[#2A7B6F]/35"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#D6453A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-[#EFEAE1] dark:bg-[#1E1E24] border border-[#E7E2D8] dark:border-[#2E2E38] self-start">
          {(['all', 'unlearned', 'learned'] as StatusFilter[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-white dark:bg-[#2B2B35] text-[#1C1917] dark:text-[#F5F2EB] shadow-xs'
                  : 'text-[#57534E] dark:text-[#A8A29E]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Topic Pills (shown in Curated Lessons mode) */}
      {catalogMode === 'curated' && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedTopic('all')}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
              selectedTopic === 'all'
                ? 'bg-[#1C1917] dark:bg-[#F5F2EB] text-white dark:text-[#141418] border-transparent'
                : 'bg-white dark:bg-[#1E1E24] text-[#57534E] dark:text-[#A8A29E] border-[#E7E2D8] dark:border-[#2E2E38] hover:border-[#D6453A]/50'
            }`}
          >
            All Topics
          </button>
          {VOCAB_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setSelectedTopic(topic)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                selectedTopic === topic
                  ? 'bg-[#D6453A] text-white border-[#D6453A]'
                  : 'bg-white dark:bg-[#1E1E24] text-[#57534E] dark:text-[#A8A29E] border-[#E7E2D8] dark:border-[#2E2E38] hover:border-[#D6453A]/50'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>
      )}

      {/* Tone Legend Strip */}
      {state.toneColorsEnabled && (
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold px-4 py-2 rounded-2xl bg-white/70 dark:bg-[#1E1E24]/70 border border-[#E7E2D8] dark:border-[#2E2E38]">
          <span className="text-[#57534E] dark:text-[#A8A29E]">Tone Colors:</span>
          <span className="tone-1">1st mā (Flat)</span>
          <span className="tone-2">2nd má (Rising)</span>
          <span className="tone-3">3rd mǎ (Dipping)</span>
          <span className="tone-4">4th mà (Falling)</span>
          <span className="tone-5">Neutral ma</span>
        </div>
      )}

      {/* Loading / Error State for Full Official Lexicon */}
      {catalogMode === 'official' && loadingOfficial ? (
        <div className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-12 text-center space-y-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#2A7B6F] mx-auto" />
          <p className="font-bold text-sm text-[#1C1917] dark:text-[#F5F2EB]">
            Loading full official HSK 3.0 lexicon (10,898 words)...
          </p>
        </div>
      ) : catalogMode === 'official' && officialError ? (
        <div className="rounded-3xl border border-[#D6453A]/40 bg-white dark:bg-[#1E1E24] p-10 text-center">
          <p className="font-bold text-sm text-[#D6453A]">{officialError}</p>
        </div>
      ) : filteredWords.length === 0 ? (
        <div className="rounded-3xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] p-10 text-center space-y-4">
          <div>
            <p className="font-bold text-base text-[#1C1917] dark:text-[#F5F2EB]">
              {search.trim()
                ? `“${search.trim()}” isn’t in this HSK lesson filter`
                : 'No matching words found'}
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">
              {search.trim()
                ? 'Look it up instantly in our 108,000+ word Mandarin Dictionary (HSK 3.0 + CC-CEDICT) or open its stroke-order tutorial!'
                : 'Try clearing your search query or switching the HSK level / topic filter.'}
            </p>
          </div>

          {search.trim() && (
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => openDictionary(search.trim())}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#D6453A] hover:bg-[#B7352B] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                Search “{search.trim()}” in Full Dictionary (108,000+ words)
              </button>
              {/[\u4e00-\u9fff]/.test(search.trim()) && (
                <button
                  type="button"
                  onClick={() => openHanziGuide(search.trim())}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#2A7B6F]/12 hover:bg-[#2A7B6F] text-[#2A7B6F] hover:text-white dark:text-[#34D399] dark:hover:text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  ✎ Stroke Tutorial for “{search.trim()}”
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pagedWords.map((word) => {
              const learned = state.learnedWordIds.includes(word.id);
              return (
                <article
                  key={word.id}
                  className={`rounded-3xl border p-5 transition-all flex flex-col justify-between ${
                    learned
                      ? 'border-[#2A7B6F]/45 bg-[#2A7B6F]/[0.03] dark:bg-[#2A7B6F]/[0.08]'
                      : 'border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24]'
                  }`}
                >
                  <div>
                    {/* Top Meta Row */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${getHskBadgeClass(
                            word.hskLevel
                          )}`}
                        >
                          {formatHskLabel(word.hskLevel)}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FAF7F2] dark:bg-[#141418] text-[#57534E] dark:text-[#A8A29E] border border-[#E7E2D8] dark:border-[#2E2E38]">
                          {word.partOfSpeech}
                        </span>
                        {word.isMustWrite && (
                          <span
                            title="HSK 3.0 Must-Write Character"
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D99B26]/15 text-[#B4780E] dark:text-[#FBBF24]"
                          >
                            ✎ Write
                          </span>
                        )}
                      </div>

                      {/* Normal & Slow Audio */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => speechEngine.speak(word.hanzi)}
                          title="Normal pronunciation"
                          className="p-2 rounded-xl bg-[#FAF7F2] dark:bg-[#141418] hover:bg-[#D6453A] hover:text-white text-[#D6453A] dark:text-[#F87171] transition-colors cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => speechEngine.speak(word.hanzi, { slow: true })}
                          title="Slow pronunciation"
                          className="p-2 rounded-xl bg-[#FAF7F2] dark:bg-[#141418] hover:bg-[#2A7B6F] hover:text-white text-[#2A7B6F] dark:text-[#34D399] transition-colors cursor-pointer"
                        >
                          <Snail className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Hanzi, Traditional (if different), Pinyin, Meaning */}
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <h2 className="font-hanzi text-3xl font-bold text-[#1C1917] dark:text-[#F5F2EB]">
                        {word.hanzi}
                      </h2>
                      {word.traditional && word.traditional !== word.hanzi && (
                        <span
                          title="Traditional Chinese form"
                          className="font-hanzi text-sm font-medium text-[#78716C] dark:text-[#A8A29E]"
                        >
                          ({word.traditional})
                        </span>
                      )}
                      <TonePinyin pinyin={word.pinyin} className="text-base font-bold" />
                    </div>
                    <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EB] mt-1">
                      {word.meaning}
                    </p>

                    {/* Example Sentence Box (shown for curated entries) */}
                    {word.example.hanzi && (
                      <div className="mt-4 p-3 rounded-2xl bg-[#FAF7F2] dark:bg-[#141418] border border-[#EFEAE1] dark:border-[#2A2A34]">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-hanzi text-sm font-medium text-[#1C1917] dark:text-[#F5F2EB]">
                              {word.example.hanzi}
                            </p>
                            <p className="text-[11px] font-semibold mt-0.5">
                              <TonePinyin pinyin={word.example.pinyin} />
                            </p>
                            <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                              {word.example.english}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => speechEngine.speak(word.example.hanzi)}
                            aria-label="Play example sentence"
                            className="p-1.5 rounded-lg text-[#2A7B6F] dark:text-[#34D399] hover:bg-[#2A7B6F]/15 shrink-0 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer: Topic + Mark Learned */}
                  <div className="mt-4 pt-3 border-t border-[#EFEAE1] dark:border-[#2A2A34] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#78716C] dark:text-[#A8A29E] truncate">
                      {word.isOfficialLexicon ? 'Official HSK 3.0 Lexicon' : word.topic}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleLearnedWord(word.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        learned
                          ? 'bg-[#2A7B6F] text-white'
                          : 'bg-[#FAF7F2] dark:bg-[#141418] border border-[#E7E2D8] dark:border-[#2E2E38] text-[#1C1917] dark:text-[#F5F2EB] hover:border-[#2A7B6F]'
                      }`}
                    >
                      {learned ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Learned
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" /> Mark Learned
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] tabular-nums">
                Page {page} of {totalPages} · Showing {(page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, filteredWords.length)} of{' '}
                {filteredWords.length.toLocaleString()}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-xs font-bold text-[#1C1917] dark:text-[#F5F2EB] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#E7E2D8] dark:border-[#2E2E38] bg-white dark:bg-[#1E1E24] text-xs font-bold text-[#1C1917] dark:text-[#F5F2EB] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

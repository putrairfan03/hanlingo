import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { AppView } from './types/mandarin';
import { Sidebar } from './components/layout/Sidebar';
import { MobileNav } from './components/layout/MobileNav';
import { TopBar } from './components/layout/TopBar';
import { SpeakingIndicatorPill } from './components/audio/SpeakingIndicatorPill';
import { QuickLookupDrawer } from './components/common/QuickLookupDrawer';
import { DashboardView } from './views/DashboardView';
import { VocabView } from './views/VocabView';
import { FlashcardsView } from './views/FlashcardsView';
import { QuizView } from './views/QuizView';
import { StoriesView } from './views/StoriesView';
import { WritingStudioView } from './views/WritingStudioView';
import { GamesHubView } from './views/GamesHubView';

const AppShell: React.FC = () => {
  const { quickDrawer, closeQuickDrawer } = useApp();
  const [activeView, setActiveView] = useState<AppView>('dashboard');

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView onNavigate={setActiveView} />;
      case 'vocab':
        return <VocabView />;
      case 'flashcards':
        return <FlashcardsView />;
      case 'quiz':
        return <QuizView />;
      case 'stories':
        return <StoriesView />;
      case 'writing':
        return <WritingStudioView />;
      case 'games':
        return <GamesHubView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#141418] text-[#1C1917] dark:text-[#F5F2EB] transition-colors">
      {/* Desktop Sidebar */}
      <Sidebar activeView={activeView} onSelectView={setActiveView} />

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <TopBar />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <MobileNav activeView={activeView} onSelectView={setActiveView} />

      {/* Live Speaking Companion Pill */}
      <SpeakingIndicatorPill />

      {/* Global Instant Dictionary & Any-Hanzi Stroke Guide Drawer */}
      <QuickLookupDrawer
        open={quickDrawer.open}
        initialTab={quickDrawer.tab}
        initialQuery={quickDrawer.query}
        initialHanzi={quickDrawer.hanzi}
        onClose={closeQuickDrawer}
      />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;

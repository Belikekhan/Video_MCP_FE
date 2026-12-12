import { useState } from 'react';
import { Menu, PanelLeftOpen, Plus } from 'lucide-react';
import ChatFeed from './components/ChatFeed';
import PromptComposer from './components/PromptComposer';
import Sidebar from './components/Sidebar';
import { useVideoGenerator } from './hooks/useVideoGenerator';

export default function App() {
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [language, setLanguage] = useState('en');

  const {
    history,
    isLoadingHistory,
    historyError,
    deletingId,
    messages,
    activeVideoId,
    isGenerating,
    generateVideo,
    selectHistoryVideo,
    startNewVideo,
    removeVideo,
    retryCloudUpload,
    loadHistory,
  } = useVideoGenerator();

  const handleSelectStarter = (prompt, starterLanguage) => {
    setLanguage(starterLanguage);
    generateVideo(prompt, starterLanguage);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0d0d0f] text-zinc-100">
      {/* Left Sidebar (desktop collapsible + mobile drawer) */}
      <Sidebar
        isDesktopOpen={desktopSidebarOpen}
        isMobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onToggleDesktop={() => setDesktopSidebarOpen((prev) => !prev)}
        videos={history}
        isLoading={isLoadingHistory}
        error={historyError}
        activeVideoId={activeVideoId}
        deletingId={deletingId}
        isGenerating={isGenerating}
        onNewVideo={startNewVideo}
        onSelectVideo={(video) => {
          setLanguage(video.language || 'en');
          selectHistoryVideo(video);
        }}
        onDeleteVideo={removeVideo}
        onRefresh={loadHistory}
      />

      {/* Main Center Canvas */}
      <main className="relative flex min-w-0 flex-1 flex-col bg-[#0d0d0f]">
        {/* Top Navigation Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] px-4">
          <div className="flex items-center gap-2">
            {/* Mobile drawer toggle */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar"
              className="inline-flex rounded-xl p-2 text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop expand toggle when collapsed */}
            {!desktopSidebarOpen && (
              <button
                type="button"
                onClick={() => setDesktopSidebarOpen(true)}
                title="Open sidebar"
                aria-label="Open sidebar"
                className="hidden rounded-xl p-2 text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100 md:inline-flex"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}

            <span className="text-sm font-medium tracking-tight text-zinc-200">
              AI Video Studio
            </span>
          </div>

          <button
            type="button"
            onClick={startNewVideo}
            disabled={isGenerating || messages.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.08] hover:text-white disabled:pointer-events-none disabled:opacity-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        </header>

        {/* Chat Feed / Empty Welcome Screen */}
        <ChatFeed
          messages={messages}
          onSelectStarter={handleSelectStarter}
          onRetryUpload={retryCloudUpload}
        />

        {/* Floating Bottom Prompt Composer */}
        <PromptComposer
          language={language}
          onLanguageChange={setLanguage}
          onSubmit={generateVideo}
          isGenerating={isGenerating}
        />
      </main>
    </div>
  );
}

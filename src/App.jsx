import { useEffect, useState } from 'react';
import { Menu, PanelLeftOpen, Plus, SquarePen } from 'lucide-react';
import ChatFeed from './components/ChatFeed';
import PromptComposer from './components/PromptComposer';
import Sidebar from './components/Sidebar';
import { useVideoGenerator } from './hooks/useVideoGenerator';
import { API_BASE_URL } from './services/api';

export default function App() {
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [language, setLanguage] = useState('en');
  const [visualMode, setVisualMode] = useState('stock');
  const [showCaptions, setShowCaptions] = useState(true);

  // Silent pre-warm ping to wake Render free-tier backend while user types
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/health`, { signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, []);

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
    generateVideo(prompt, starterLanguage, visualMode, showCaptions);
  };

  return (
    <div className="flex h-[100dvh] w-screen overflow-hidden bg-[#09090b] text-zinc-100">
      {/* Left Sidebar (desktop collapsible + mobile slide-over drawer) */}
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
      <main className="relative flex min-w-0 flex-1 flex-col bg-[#09090b]">
        {/* Sticky Top Navigation Bar */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#09090b]/80 px-2.5 backdrop-blur-md md:px-4">
          <div className="flex items-center gap-1.5">
            {/* Mobile drawer toggle (44px touch target) */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-zinc-300 transition hover:bg-white/[0.06] hover:text-white active:scale-[0.96] md:hidden"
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
                className="hidden h-9 w-9 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100 md:inline-flex"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}

            <span className="hidden text-sm font-medium tracking-tight text-zinc-100 md:inline">
              AI Video Studio
            </span>
          </div>

          {/* Centered title on mobile */}
          <span className="text-sm font-semibold tracking-tight text-zinc-100 md:hidden">
            AI Video Studio
          </span>

          {/* Mobile quick "+ New" icon button (44px touch target) */}
          <button
            type="button"
            onClick={startNewVideo}
            disabled={isGenerating}
            aria-label="New video"
            title="New video"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-zinc-300 transition hover:bg-white/[0.06] hover:text-white active:scale-[0.96] disabled:pointer-events-none disabled:opacity-40 md:hidden"
          >
            <SquarePen className="h-5 w-5" />
          </button>

          {/* Desktop "New" pill button */}
          <button
            type="button"
            onClick={startNewVideo}
            disabled={isGenerating || messages.length === 0}
            className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.08] hover:text-white active:scale-[0.98] disabled:pointer-events-none disabled:opacity-0 md:inline-flex"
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
          visualMode={visualMode}
          onVisualModeChange={setVisualMode}
          showCaptions={showCaptions}
          onShowCaptionsChange={setShowCaptions}
          onSubmit={generateVideo}
          isGenerating={isGenerating}
        />
      </main>
    </div>
  );
}

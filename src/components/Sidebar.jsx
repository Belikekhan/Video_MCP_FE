import {
  Film,
  Loader2,
  PanelLeftClose,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';

const LANGUAGE_BADGE_STYLES = {
  en: 'bg-sky-500/15 text-sky-300 border-sky-500/25',
  hi: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
  mr: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
};

export default function Sidebar({
  isDesktopOpen,
  isMobileOpen,
  onCloseMobile,
  onToggleDesktop,
  videos,
  isLoading,
  error,
  activeVideoId,
  deletingId,
  isGenerating,
  onNewVideo,
  onSelectVideo,
  onDeleteVideo,
  onRefresh,
}) {
  const handleSelect = (video) => {
    onSelectVideo(video);
    onCloseMobile();
  };

  const handleNew = () => {
    onNewVideo();
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm transition-opacity md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-full flex-col border-r border-white/10 bg-[#111114] transition-all duration-300 ease-out md:relative ${
          isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        } ${
          isDesktopOpen
            ? 'w-[82vw] max-w-72 md:w-72 md:translate-x-0'
            : 'w-[82vw] max-w-72 md:w-0 md:translate-x-0 md:overflow-hidden md:border-r-0'
        }`}
      >
        <div className="flex h-full w-full max-w-72 flex-col md:w-72">
          {/* Header & New Video */}
          <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
            <button
              type="button"
              onClick={handleNew}
              disabled={isGenerating}
              className="flex min-h-[44px] flex-1 items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-white/[0.09] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4 text-zinc-300" />
              <span>New Video</span>
            </button>

            <button
              type="button"
              onClick={onToggleDesktop}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="hidden h-11 w-11 items-center justify-center rounded-xl border border-transparent text-zinc-400 transition hover:border-white/10 hover:bg-white/[0.06] hover:text-zinc-100 active:scale-[0.98] md:inline-flex"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              title="Close menu"
              aria-label="Close menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-transparent text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100 active:scale-[0.98] md:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Section label */}
          <div className="flex items-center justify-between px-4 pt-2 pb-1">
            <span className="text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
              Recent Videos
            </span>
            <button
              type="button"
              onClick={onRefresh}
              title="Refresh history"
              aria-label="Refresh history"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-zinc-300 active:scale-[0.95]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>

          {/* History List */}
          <div className="flex-1 overflow-y-auto px-2.5 py-1.5">
            {isLoading && videos.length === 0 ? (
              <div className="space-y-2 px-1.5 py-2">
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="h-11 animate-pulse rounded-xl bg-white/[0.04]"
                  />
                ))}
              </div>
            ) : error && videos.length === 0 ? (
              <div className="mx-1.5 mt-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs text-zinc-400">
                <p className="text-zinc-300">Could not reach backend</p>
                <p className="mt-1 text-zinc-500">{error}</p>
              </div>
            ) : videos.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                <Film className="mb-2.5 h-6 w-6 text-zinc-600" />
                <p className="text-xs font-medium text-zinc-400">
                  No videos yet
                </p>
                <p className="mt-1 text-[11px] text-zinc-600">
                  Your generated videos will appear here.
                </p>
              </div>
            ) : (
              <ul className="space-y-1">
                {videos.map((video) => {
                  const isActive = activeVideoId === video.id;
                  const isDeleting = deletingId === video.id;
                  const langCode = (video.language || 'en').toLowerCase();
                  const badgeStyle =
                    LANGUAGE_BADGE_STYLES[langCode] || LANGUAGE_BADGE_STYLES.en;

                  return (
                    <li key={video.id}>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelect(video)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelect(video);
                          }
                        }}
                        className={`group flex min-h-[44px] cursor-pointer items-center justify-between gap-1.5 rounded-xl pl-2.5 pr-1 py-1 text-sm transition active:scale-[0.98] ${
                          isActive
                            ? 'bg-white/10 text-white ring-1 ring-white/10'
                            : 'text-zinc-300 hover:bg-white/[0.05] hover:text-white'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span
                            className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${badgeStyle}`}
                          >
                            {langCode.toUpperCase()}
                          </span>
                          <span className="truncate text-[13px]">
                            {video.prompt || video.title}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteVideo(video.id);
                          }}
                          disabled={isDeleting}
                          title="Delete video"
                          aria-label={`Delete ${video.prompt || 'video'}`}
                          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-red-500/15 hover:text-red-400 active:scale-[0.95] ${
                            isDeleting
                              ? 'opacity-100'
                              : 'opacity-100 md:opacity-0 md:group-hover:opacity-100'
                          }`}
                        >
                          {isDeleting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-400" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-white/10 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-[11px] text-zinc-500">
            <div className="flex items-center justify-between">
              <span>AI Video Studio</span>
              <span className="text-zinc-400">EN · HI · MR</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

import { useEffect, useRef } from 'react';
import { AlertCircle, ArrowUpRight, Film, Sparkles } from 'lucide-react';
import GenerationLoader from './GenerationLoader';
import VideoCard from './VideoCard';

const STARTER_CHIPS = [
  {
    language: 'en',
    badge: 'English',
    shortBadge: 'EN',
    prompt: '3 morning habits for laser-sharp focus and productivity',
  },
  {
    language: 'hi',
    badge: 'हिन्दी',
    shortBadge: 'HI',
    prompt: 'सुबह जल्दी उठने के 3 चमत्कारी फायदे और दिन की सही शुरुआत',
  },
  {
    language: 'mr',
    badge: 'मराठी',
    shortBadge: 'MR',
    prompt: 'यशस्वी आयुष्यासाठी दररोज पाळावयाच्या ३ महत्त्वाच्या सवयी',
  },
];

const BADGE_LABEL = {
  en: 'EN',
  hi: 'HI',
  mr: 'MR',
};

export default function ChatFeed({
  messages,
  onSelectStarter,
  onRetryUpload,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-36 pt-4 sm:pb-40 sm:pt-10">
        {/* Subtle radial ambient glow behind welcome heading */}
        <div
          className="pointer-events-none absolute top-1/3 left-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-3xl sm:h-72 sm:w-72"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-2xl text-center">
          <div className="mx-auto mb-3.5 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-[#18181b]/80 shadow-lg backdrop-blur-xl sm:mb-5 sm:h-12 sm:w-12">
            <Film className="h-5 w-5 text-indigo-300" />
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            What video shall we create?
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-400 sm:mt-2.5 sm:text-sm">
            Enter a topic below or pick a starter prompt in English, हिन्दी, or मराठी.
          </p>

          {/* Responsive Starter Grid: clean stacked cards on mobile, 3-col grid on sm+ */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:mt-8 sm:grid-cols-3 sm:gap-3">
            {STARTER_CHIPS.map((chip) => (
              <button
                key={chip.language}
                type="button"
                onClick={() => onSelectStarter(chip.prompt, chip.language)}
                className="group flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#18181b]/80 px-3.5 py-3 text-left backdrop-blur-xl transition hover:border-white/20 hover:bg-[#18181b] active:scale-[0.98] sm:flex-col sm:items-start sm:justify-between sm:p-4"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:w-full sm:flex-col sm:items-start sm:gap-2.5">
                  <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                    <span className="sm:hidden">{chip.shortBadge}</span>
                    <span className="hidden sm:inline">{chip.badge}</span>
                  </span>
                  <span className="line-clamp-2 text-[13px] leading-snug text-zinc-200 group-hover:text-white sm:line-clamp-none">
                    {chip.prompt}
                  </span>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:text-zinc-300 sm:hidden" />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-3 pt-4 pb-44 sm:px-4 sm:pt-6 sm:pb-48">
      <div className="mx-auto max-w-3xl space-y-6 sm:space-y-8">
        {messages.map((item) => (
          <div key={item.id} className="space-y-4 sm:space-y-5">
            {/* User prompt bubble (right aligned) */}
            <div className="animate-fade-in-up flex justify-end">
              <div className="max-w-[85%] rounded-2xl border border-white/10 bg-[#18181b]/80 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-100 shadow-sm backdrop-blur-xl md:max-w-[70%] sm:px-4 sm:py-3">
                <div className="mb-1 flex items-center justify-end gap-2">
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-zinc-300 uppercase">
                    {BADGE_LABEL[item.language] || 'EN'}
                  </span>
                </div>
                <p className="whitespace-pre-wrap">{item.prompt}</p>
              </div>
            </div>

            {/* AI response (left aligned) */}
            <div className="animate-fade-in-up flex items-start gap-2.5 sm:gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#18181b]/80 backdrop-blur-xl">
                <Sparkles className="h-4 w-4 text-indigo-300" />
              </div>

              <div className="min-w-0 flex-1">
                {item.status === 'generating' && (
                  <GenerationLoader
                    currentStep={item.step}
                    renderProgress={item.renderProgress}
                    visualMode={item.visualMode}
                  />
                )}

                {item.status === 'ready' && (
                  <VideoCard item={item} onRetryUpload={onRetryUpload} />
                )}

                {item.status === 'error' && (
                  <div className="max-w-xl rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-sm text-red-200 backdrop-blur-xl">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                      <div className="min-w-0">
                        <p className="font-medium text-red-100">
                          Video generation failed
                        </p>
                        <p className="mt-1 break-words text-xs text-red-200/80">
                          {item.error}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

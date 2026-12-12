import { useEffect, useRef } from 'react';
import { AlertCircle, Film, Sparkles } from 'lucide-react';
import GenerationLoader from './GenerationLoader';
import VideoCard from './VideoCard';

const STARTER_CHIPS = [
  {
    language: 'en',
    badge: 'English',
    prompt: '3 morning habits for laser-sharp focus and productivity',
  },
  {
    language: 'hi',
    badge: 'हिन्दी',
    prompt: 'सुबह जल्दी उठने के 3 चमत्कारी फायदे और दिन की सही शुरुआत',
  },
  {
    language: 'mr',
    badge: 'मराठी',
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
      <div className="flex flex-1 flex-col items-center justify-center px-4 pb-32 pt-10">
        <div className="w-full max-w-2xl text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-[#1e1e24] shadow-lg">
            <Film className="h-5 w-5 text-indigo-300" />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            What video shall we create?
          </h1>
          <p className="mx-auto mt-2.5 max-w-md text-sm text-zinc-400">
            Enter a topic below or pick a starter prompt in English, हिन्दी, or मराठी.
          </p>

          {/* 3 Clickable Starter Chips */}
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {STARTER_CHIPS.map((chip) => (
              <button
                key={chip.language}
                type="button"
                onClick={() => onSelectStarter(chip.prompt, chip.language)}
                className="group flex flex-col items-start justify-between rounded-2xl border border-white/10 bg-[#1e1e24]/80 p-4 text-left transition hover:border-white/20 hover:bg-[#25252d]"
              >
                <span className="mb-2.5 inline-flex rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                  {chip.badge}
                </span>
                <span className="text-[13px] leading-snug text-zinc-200 group-hover:text-white">
                  {chip.prompt}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-6 pb-40">
      <div className="mx-auto max-w-3xl space-y-8">
        {messages.map((item) => (
          <div key={item.id} className="space-y-5">
            {/* User prompt bubble (right aligned) */}
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl border border-white/10 bg-[#1e1e24] px-4 py-3 text-sm leading-relaxed text-zinc-100 shadow-sm sm:max-w-[75%]">
                <div className="mb-1 flex items-center justify-end gap-2">
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-zinc-300 uppercase">
                    {BADGE_LABEL[item.language] || 'EN'}
                  </span>
                </div>
                <p className="whitespace-pre-wrap">{item.prompt}</p>
              </div>
            </div>

            {/* AI response (left aligned) */}
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#1e1e24]">
                <Sparkles className="h-4 w-4 text-indigo-300" />
              </div>

              <div className="min-w-0 flex-1">
                {item.status === 'generating' && (
                  <GenerationLoader
                    currentStep={item.step}
                    renderProgress={item.renderProgress}
                  />
                )}

                {item.status === 'ready' && (
                  <VideoCard item={item} onRetryUpload={onRetryUpload} />
                )}

                {item.status === 'error' && (
                  <div className="max-w-xl rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-sm text-red-200">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                      <div>
                        <p className="font-medium text-red-100">
                          Video generation failed
                        </p>
                        <p className="mt-1 text-xs text-red-200/80">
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

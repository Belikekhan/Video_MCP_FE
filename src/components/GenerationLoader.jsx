import { CheckCircle2, Circle, Loader2, Sparkles } from 'lucide-react';

const PIPELINE_STEPS = [
  { id: 1, label: 'Writing script & scenes' },
  { id: 2, label: 'Generating voiceover & visuals' },
  { id: 3, label: 'Rendering MP4 in browser' },
  { id: 4, label: 'Saving to cloud' },
];

export default function GenerationLoader({ currentStep = 1, renderProgress = 0 }) {
  const safeProgress = Math.max(0, Math.min(100, Math.round(renderProgress)));

  return (
    <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#1e1e24]/85 p-5 shadow-2xl backdrop-blur-xl">
      {/* Subtle animated gradient pulse + shimmer */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/[0.07] via-transparent to-purple-500/[0.06] animate-pulse"
        aria-hidden="true"
      />
      <div
        className="animate-shimmer pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent"
        aria-hidden="true"
      />

      <div className="relative z-10">
        {/* Card Header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06]">
              <Sparkles className="h-4 w-4 text-indigo-300" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-zinc-100">
                Creating your video
              </h3>
              <p className="text-xs text-zinc-400">
                Powered by AI + browser FFmpeg rendering
              </p>
            </div>
          </div>

          {currentStep === 3 && (
            <span className="rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium tabular-nums text-indigo-300">
              {safeProgress}%
            </span>
          )}
        </div>

        {/* 4-Step Pipeline Tracker */}
        <div className="space-y-3">
          {PIPELINE_STEPS.map((step) => {
            const isDone = currentStep > step.id;
            const isActive = currentStep === step.id;

            return (
              <div key={step.id} className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : isActive ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-400" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-zinc-600" />
                    )}

                    <span
                      className={`text-sm transition-colors ${
                        isDone
                          ? 'text-zinc-300'
                          : isActive
                            ? 'font-medium text-white'
                            : 'text-zinc-500'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>

                  {isDone && (
                    <span className="text-[11px] font-medium text-emerald-400/90">
                      Done
                    </span>
                  )}
                </div>

                {/* Live percentage bar for step 3 */}
                {step.id === 3 && (isActive || isDone) && (
                  <div className="pl-6.5">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-400 to-emerald-400 transition-all duration-300 ease-out"
                        style={{
                          width: `${isDone ? 100 : safeProgress}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

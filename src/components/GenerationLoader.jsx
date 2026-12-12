import { CheckCircle2, Circle, Film, Loader2, Sparkles } from 'lucide-react';

const MODE_CONFIG = {
  stock: {
    badge: 'Real Video',
    step2Label: 'Fetching HD stock video clips...',
    subtitle: 'Pixabay HD clips + browser FFmpeg',
    Icon: Film,
  },
  ai: {
    badge: 'AI Animated',
    step2Label: 'Generating AI visuals...',
    subtitle: 'Style-locked AI art + Ken Burns',
    Icon: Sparkles,
  },
};

export default function GenerationLoader({
  currentStep = 1,
  renderProgress = 0,
  visualMode = 'stock',
}) {
  const safeProgress = Math.max(0, Math.min(100, Math.round(renderProgress)));
  const mode = MODE_CONFIG[visualMode] || MODE_CONFIG.stock;
  const ModeIcon = mode.Icon;

  const pipelineSteps = [
    { id: 1, label: 'Writing script & scenes' },
    { id: 2, label: mode.step2Label },
    { id: 3, label: 'Rendering MP4 in browser' },
    { id: 4, label: 'Saving to cloud' },
  ];

  return (
    <div className="animate-fade-in-up relative w-full max-w-xl overflow-hidden rounded-2xl p-[1px] shadow-2xl">
      {/* Subtle animated gradient border */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/30 via-white/10 to-purple-500/25"
        aria-hidden="true"
      />

      <div className="relative overflow-hidden rounded-[15px] bg-[#18181b]/90 p-4 backdrop-blur-xl sm:p-5">
        {/* Shimmer sweep */}
        <div
          className="animate-shimmer pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10">
          {/* Card Header */}
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06]">
                <ModeIcon className="h-4 w-4 text-indigo-300" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="truncate text-sm font-medium text-zinc-100">
                    Creating your video
                  </h3>
                  <span className="shrink-0 rounded-md border border-indigo-400/25 bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-200">
                    {mode.badge}
                  </span>
                </div>
                <p className="truncate text-xs text-zinc-400">{mode.subtitle}</p>
              </div>
            </div>

            {currentStep === 3 && (
              <span className="shrink-0 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium tabular-nums text-indigo-300">
                {safeProgress}%
              </span>
            )}
          </div>

          {/* 4-Step Compact Pipeline Tracker */}
          <div className="space-y-2.5">
            {pipelineSteps.map((step) => {
              const isDone = currentStep > step.id;
              const isActive = currentStep === step.id;

              return (
                <div key={step.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : isActive ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-400" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-zinc-600" />
                      )}

                      <span
                        className={`truncate text-[13px] transition-colors sm:text-sm ${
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
                      <span className="shrink-0 text-[11px] font-medium text-emerald-400/90">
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
    </div>
  );
}

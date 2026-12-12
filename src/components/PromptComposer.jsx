import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  Film,
  Globe,
  Loader2,
  Sparkles,
  Subtitles,
} from 'lucide-react';

const LANGUAGES = [
  { code: 'en', label: 'EN', fullLabel: 'English' },
  { code: 'hi', label: 'हिन्दी', fullLabel: 'हिन्दी' },
  { code: 'mr', label: 'मराठी', fullLabel: 'मराठी' },
];

const VISUAL_MODES = [
  { id: 'stock', label: 'Real Video', shortLabel: 'Real', Icon: Film },
  { id: 'ai', label: 'AI Animated', shortLabel: 'AI', Icon: Sparkles },
];

export default function PromptComposer({
  language,
  onLanguageChange,
  visualMode: controlledVisualMode,
  onVisualModeChange,
  showCaptions: controlledShowCaptions,
  onShowCaptionsChange,
  onSubmit,
  isGenerating,
}) {
  const [text, setText] = useState('');
  const [internalVisualMode, setInternalVisualMode] = useState('stock');
  const [internalShowCaptions, setInternalShowCaptions] = useState(true);
  const textareaRef = useRef(null);

  const visualMode = controlledVisualMode ?? internalVisualMode;
  const setVisualMode = onVisualModeChange ?? setInternalVisualMode;

  const showCaptions = controlledShowCaptions ?? internalShowCaptions;
  const setShowCaptions = onShowCaptionsChange ?? setInternalShowCaptions;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [text]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || isGenerating) return;
    onSubmit(trimmed, language, visualMode, showCaptions);
    setText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const canSend = text.trim().length > 0 && !isGenerating;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#09090b] via-[#09090b]/95 to-transparent px-3 pt-8 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-6">
      <form
        onSubmit={handleSubmit}
        className="pointer-events-auto mx-auto w-full max-w-3xl rounded-2xl border border-white/10 bg-[#18181b]/80 p-2.5 shadow-2xl backdrop-blur-xl transition focus-within:border-white/20 sm:p-3"
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isGenerating}
          placeholder="Describe your video topic in English, हिन्दी, or मराठी..."
          className="max-h-[112px] w-full resize-none bg-transparent px-2 py-1.5 text-[16px] leading-relaxed text-zinc-100 placeholder-zinc-500 focus:outline-none disabled:opacity-60 md:text-sm"
        />

        <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-white/[0.06] pt-2.5 sm:gap-2">
          {/* Clean, single-row controls (no horizontal scroll needed) */}
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
            {/* Mobile Language Dropdown (< sm) */}
            <div className="relative flex shrink-0 items-center sm:hidden">
              <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-400" />
              <select
                value={language}
                onChange={(e) => onLanguageChange(e.target.value)}
                disabled={isGenerating}
                aria-label="Video language"
                className="h-9 appearance-none rounded-xl border border-white/10 bg-black/35 pr-7 pl-7.5 text-xs font-medium text-zinc-100 outline-none transition focus:border-white/25 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {LANGUAGES.map((lang) => (
                  <option
                    key={lang.code}
                    value={lang.code}
                    className="bg-[#18181b] text-zinc-100"
                  >
                    {lang.fullLabel}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-zinc-400" />
            </div>

            {/* Desktop Language Pills (sm+) */}
            <div
              className="hidden shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-black/30 p-1 sm:flex"
              role="radiogroup"
              aria-label="Video language"
            >
              <Globe className="mx-1 h-3.5 w-3.5 shrink-0 text-zinc-400" />
              {LANGUAGES.map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={isGenerating}
                    onClick={() => onLanguageChange(lang.code)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition active:scale-[0.97] ${
                      active
                        ? 'bg-white/15 text-white shadow-xs'
                        : 'text-zinc-400 hover:text-zinc-200'
                    } disabled:cursor-not-allowed`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>

            {/* Real Video / AI Animated Switch */}
            <div
              className="flex h-9 shrink-0 items-center gap-0.5 rounded-xl border border-white/10 bg-black/35 p-0.5 sm:h-auto sm:gap-1 sm:p-1"
              role="radiogroup"
              aria-label="Visual mode"
            >
              {VISUAL_MODES.map(({ id, label, shortLabel, Icon }) => {
                const active = visualMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={isGenerating}
                    onClick={() => setVisualMode(id)}
                    className={`inline-flex h-full shrink-0 items-center gap-1 rounded-[10px] px-2 text-xs font-medium transition active:scale-[0.97] sm:rounded-lg sm:px-2.5 sm:py-1 ${
                      active
                        ? 'bg-indigo-500/25 text-indigo-200 shadow-xs ring-1 ring-indigo-400/30'
                        : 'text-zinc-400 hover:text-zinc-200'
                    } disabled:cursor-not-allowed`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="sm:hidden">{shortLabel}</span>
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Clean Captions Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={showCaptions}
              disabled={isGenerating}
              onClick={() => setShowCaptions(!showCaptions)}
              title={
                showCaptions
                  ? 'Burned-in captions enabled'
                  : 'Burned-in captions disabled'
              }
              className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border px-2.5 text-xs font-medium transition active:scale-[0.97] sm:h-auto sm:gap-1.5 sm:py-1.5 ${
                showCaptions
                  ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                  : 'border-white/10 bg-black/35 text-zinc-400 hover:text-zinc-200'
              } disabled:cursor-not-allowed`}
            >
              <Subtitles className="h-3.5 w-3.5 shrink-0" />
              <span>CC</span>
            </button>
          </div>

          {/* Prominent Send Button anchored on the right */}
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Generate video"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-zinc-950 shadow-lg transition hover:bg-zinc-200 active:scale-[0.95] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-zinc-500 disabled:shadow-none sm:h-10 sm:w-10"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

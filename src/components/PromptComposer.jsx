import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Globe, Loader2 } from 'lucide-react';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'mr', label: 'मराठी' },
];

export default function PromptComposer({
  language,
  onLanguageChange,
  onSubmit,
  isGenerating,
}) {
  const [text, setText] = useState('');
  const textareaRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || isGenerating) return;
    onSubmit(trimmed, language);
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
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#0d0d0f] via-[#0d0d0f]/95 to-transparent px-4 pt-6 pb-4 sm:pb-6">
      <form
        onSubmit={handleSubmit}
        className="pointer-events-auto mx-auto w-full max-w-3xl rounded-2xl border border-white/10 bg-[#1e1e24]/95 p-3 shadow-2xl backdrop-blur-xl transition focus-within:border-white/20"
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isGenerating}
          placeholder="Describe your video topic in English, Hindi, or Marathi..."
          className="max-h-40 w-full resize-none bg-transparent px-2 py-1.5 text-sm leading-relaxed text-zinc-100 placeholder-zinc-500 focus:outline-none disabled:opacity-60"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
          {/* Compact Language Selector Pills */}
          <div
            className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/25 p-1"
            role="radiogroup"
            aria-label="Video language"
          >
            <Globe className="mx-1.5 h-3.5 w-3.5 text-zinc-400" />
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
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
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

          {/* Send Button */}
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Generate video"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-zinc-500"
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

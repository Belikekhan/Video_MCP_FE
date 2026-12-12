import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Download,
  FileText,
  Loader2,
  RefreshCw,
} from 'lucide-react';

const LANGUAGE_LABELS = {
  en: 'English',
  hi: 'हिन्दी',
  mr: 'मराठी',
};

export default function VideoCard({ item, onRetryUpload }) {
  const [isScriptOpen, setIsScriptOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const {
    id,
    title,
    prompt,
    language = 'en',
    videoUrl,
    cloudUrl,
    cloudStatus = 'saved',
    script,
    scenes = [],
  } = item;

  const playbackUrl = videoUrl || cloudUrl;
  const langLabel = LANGUAGE_LABELS[language] || 'English';
  const hasScriptContent =
    Boolean(script && script.trim()) ||
    (Array.isArray(scenes) && scenes.length > 0);

  const handleDownload = async () => {
    if (!playbackUrl || isDownloading) return;

    const safeTitle = String(title || prompt || 'ai-video')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const filename = `${safeTitle || 'ai-video'}.mp4`;

    // Local blob URLs can be downloaded directly via anchor tag
    if (playbackUrl.startsWith('blob:')) {
      const link = document.createElement('a');
      link.href = playbackUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    setIsDownloading(true);
    try {
      const response = await fetch(playbackUrl);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch {
      window.open(playbackUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="animate-fade-in-up w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#18181b]/80 shadow-2xl backdrop-blur-xl">
      {/* Header status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5 sm:px-4 sm:py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium text-zinc-200">
            {langLabel}
          </span>

          {cloudStatus === 'uploading' && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] text-indigo-300">
              <Loader2 className="h-3 w-3 animate-spin" />
              Saving to cloud...
            </span>
          )}

          {cloudStatus === 'saved' && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              Saved to cloud
            </span>
          )}

          {cloudStatus === 'error' && (
            <button
              type="button"
              onClick={() => onRetryUpload?.(id)}
              className="inline-flex items-center gap-1 rounded-full border border-amber-400/25 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-300 transition hover:bg-amber-500/20 active:scale-[0.97]"
            >
              <RefreshCw className="h-3 w-3" />
              Retry cloud save
            </button>
          )}
        </div>
      </div>

      {/* Constrained 9:16 Video Player */}
      <div className="bg-black/30 p-3 sm:p-4">
        {playbackUrl ? (
          <video
            key={playbackUrl}
            src={playbackUrl}
            controls
            playsInline
            preload="metadata"
            className="mx-auto aspect-[9/16] max-h-[62dvh] w-auto rounded-2xl bg-black object-contain shadow-2xl ring-1 ring-white/15"
          />
        ) : (
          <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 text-zinc-500">
            <Cloud className="mb-2 h-6 w-6" />
            <p className="text-xs">Video preview unavailable</p>
          </div>
        )}
      </div>

      {/* Thumb-friendly Action Bar (Full-width on mobile, inline on sm+) */}
      <div className="flex flex-col gap-2 border-t border-white/10 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3">
        <button
          type="button"
          onClick={handleDownload}
          disabled={!playbackUrl || isDownloading}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-zinc-500 sm:w-auto"
        >
          {isDownloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span>Download MP4</span>
        </button>

        {hasScriptContent && (
          <button
            type="button"
            onClick={() => setIsScriptOpen((prev) => !prev)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.1] hover:text-white active:scale-[0.98] sm:w-auto"
          >
            <FileText className="h-4 w-4 text-zinc-400" />
            <span>View Script</span>
            {isScriptOpen ? (
              <ChevronUp className="h-4 w-4 text-zinc-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-zinc-400" />
            )}
          </button>
        )}
      </div>

      {/* Expandable Script & Scenes */}
      {hasScriptContent && isScriptOpen && (
        <div className="border-t border-white/10 bg-black/25 px-3.5 py-3.5 text-sm leading-relaxed text-zinc-300 sm:px-4">
          {Array.isArray(scenes) && scenes.length > 0 ? (
            <div className="space-y-2.5">
              {scenes.map((scene, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
                >
                  <div className="mb-1 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                    Scene {index + 1}
                  </div>
                  <p className="text-[13px] text-zinc-100">
                    {scene.narration || scene.text || scene.caption || '—'}
                  </p>
                  {scene.caption && scene.narration && scene.caption !== scene.narration && (
                    <p className="mt-1 text-[11px] text-zinc-400">
                      Caption: {scene.caption}
                    </p>
                  )}
                  {(scene.imagePrompt || scene.visualPrompt) && (
                    <p className="mt-1.5 text-[11px] text-zinc-500">
                      Visual: {scene.imagePrompt || scene.visualPrompt}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="whitespace-pre-wrap text-[13px] text-zinc-300">
              {script}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteVideo,
  fetchVideos,
  generateVideoAssets,
  normalizeLanguageCode,
  normalizeVideoRecord,
  uploadRenderedVideo,
} from '../services/api';
import { renderVideoWithFFmpeg } from '../utils/ffmpegRenderer';

function createEntryId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildScriptText(data) {
  if (typeof data?.script === 'string' && data.script.trim()) {
    return data.script.trim();
  }
  if (Array.isArray(data?.scenes)) {
    return data.scenes
      .map(
        (scene, idx) =>
          `Scene ${idx + 1}: ${scene.narration || scene.text || scene.caption || ''}`
      )
      .filter((line) => !line.endsWith(': '))
      .join('\n\n');
  }
  return '';
}

export function useVideoGenerator() {
  const [history, setHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [messages, setMessages] = useState([]);
  const [activeVideoId, setActiveVideoId] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const blobUrlsRef = useRef(new Set());
  const blobsByMessageIdRef = useRef(new Map());

  const loadHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    setHistoryError(null);
    try {
      const items = await fetchVideos();
      setHistory(items);
    } catch (error) {
      setHistoryError(
        error?.response?.data?.message ||
          error?.message ||
          'Unable to load video history.'
      );
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    const urls = blobUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const updateMessage = useCallback((entryId, patch) => {
    setMessages((prev) =>
      prev.map((item) => (item.id === entryId ? { ...item, ...patch } : item))
    );
  }, []);

  const uploadInBackground = useCallback(
    async (entryId, backendVideoId, blob) => {
      if (!backendVideoId) {
        updateMessage(entryId, { cloudStatus: 'saved' });
        return;
      }

      updateMessage(entryId, { cloudStatus: 'uploading' });

      try {
        const uploadRes = await uploadRenderedVideo(backendVideoId, blob);
        const normalized = normalizeVideoRecord(uploadRes?.video || uploadRes);
        const cloudUrl = normalized.videoUrl || '';

        updateMessage(entryId, {
          cloudStatus: 'saved',
          cloudUrl,
        });

        await loadHistory();
      } catch (error) {
        updateMessage(entryId, {
          cloudStatus: 'error',
          cloudError:
            error?.response?.data?.message ||
            error?.message ||
            'Cloud upload failed',
        });
      }
    },
    [loadHistory, updateMessage]
  );

  const retryCloudUpload = useCallback(
    async (entryId) => {
      const entry = messages.find((m) => m.id === entryId);
      const blob = blobsByMessageIdRef.current.get(entryId);
      if (!entry || !blob || !entry.videoId) return;
      await uploadInBackground(entryId, entry.videoId, blob);
    },
    [messages, uploadInBackground]
  );

  const generateVideo = useCallback(
    async (
      rawPrompt,
      rawLanguage,
      rawVisualMode = 'stock',
      rawShowCaptions = true
    ) => {
      const prompt = String(rawPrompt || '').trim();
      const language = normalizeLanguageCode(rawLanguage);
      const visualMode = rawVisualMode === 'ai' ? 'ai' : 'stock';
      const showCaptions = Boolean(rawShowCaptions);

      if (!prompt || isGenerating) return;

      const entryId = createEntryId();
      setActiveVideoId(null);
      setIsGenerating(true);

      setMessages((prev) => [
        ...prev,
        {
          id: entryId,
          prompt,
          language,
          visualMode,
          showCaptions,
          status: 'generating',
          step: 1,
          renderProgress: 0,
          cloudStatus: 'idle',
          videoId: null,
          videoUrl: '',
          cloudUrl: '',
          title: prompt,
          script: '',
          scenes: [],
          error: '',
        },
      ]);

      try {
        // Step 1 -> Step 2: Script, voiceover, and visual assets from backend
        const assets = await generateVideoAssets({
          prompt,
          language,
          visualMode,
        });
        const backendVideoId = assets?.videoId || assets?.id || assets?._id || '';
        const scenes = Array.isArray(assets?.scenes) ? assets.scenes : [];
        const script = buildScriptText(assets);
        const title = assets?.title || prompt;

        if (scenes.length === 0) {
          throw new Error('The backend returned no scenes to render.');
        }

        // Mark step 1 & 2 complete and transition to step 3 (FFmpeg render)
        updateMessage(entryId, {
          videoId: backendVideoId,
          title,
          script,
          scenes,
          step: 2,
        });

        await new Promise((resolve) => setTimeout(resolve, 250));

        updateMessage(entryId, {
          step: 3,
          renderProgress: 0,
        });

        // Step 3: Client-side FFmpeg.wasm stitching (with optional Devanagari-safe caption overlays)
        const { blob, url } = await renderVideoWithFFmpeg({
          scenes,
          language,
          showCaptions,
          onProgress: (percent) => {
            updateMessage(entryId, { renderProgress: percent });
          },
        });

        blobUrlsRef.current.add(url);
        blobsByMessageIdRef.current.set(entryId, blob);

        // Immediately show local Blob URL in VideoCard for instant playback
        updateMessage(entryId, {
          status: 'ready',
          step: 4,
          renderProgress: 100,
          videoUrl: url,
          cloudStatus: backendVideoId ? 'uploading' : 'saved',
        });

        setIsGenerating(false);

        if (backendVideoId) {
          setActiveVideoId(backendVideoId);
          void uploadInBackground(entryId, backendVideoId, blob);
        }
      } catch (error) {
        const message =
          error?.response?.data?.message ||
          error?.response?.data?.error ||
          error?.message ||
          'Something went wrong while creating your video.';

        updateMessage(entryId, {
          status: 'error',
          error: message,
        });
        setIsGenerating(false);
      }
    },
    [isGenerating, updateMessage, uploadInBackground]
  );

  const selectHistoryVideo = useCallback((video) => {
    const normalized = normalizeVideoRecord(video);
    setActiveVideoId(normalized.id);
    setMessages([
      {
        id: `history_${normalized.id}`,
        videoId: normalized.id,
        prompt: normalized.prompt,
        title: normalized.title,
        language: normalized.language,
        status: 'ready',
        step: 4,
        renderProgress: 100,
        cloudStatus: 'saved',
        videoUrl: normalized.videoUrl,
        cloudUrl: normalized.videoUrl,
        script: buildScriptText(normalized),
        scenes: normalized.scenes,
        error: '',
      },
    ]);
  }, []);

  const startNewVideo = useCallback(() => {
    if (isGenerating) return;
    setActiveVideoId(null);
    setMessages([]);
  }, [isGenerating]);

  const removeVideo = useCallback(
    async (videoId) => {
      if (!videoId || deletingId) return;
      setDeletingId(videoId);
      try {
        await deleteVideo(videoId);
        setHistory((prev) => prev.filter((item) => item.id !== videoId));
        if (activeVideoId === videoId) {
          setActiveVideoId(null);
          setMessages([]);
        }
      } catch (error) {
        setHistoryError(
          error?.response?.data?.message ||
            error?.message ||
            'Failed to delete video.'
        );
      } finally {
        setDeletingId(null);
      }
    },
    [activeVideoId, deletingId]
  );

  return {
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
  };
}

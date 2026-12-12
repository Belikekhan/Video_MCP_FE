import axios from 'axios';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

/**
 * Normalizes a video item returned by the backend into a consistent frontend shape.
 */
export function normalizeVideoRecord(item = {}) {
  return {
    id: item.id || item._id || '',
    prompt: item.prompt || item.topic || item.title || 'Untitled video',
    title: item.title || item.prompt || item.topic || 'Untitled video',
    language: normalizeLanguageCode(item.language),
    videoUrl: item.video_url || item.videoUrl || item.url || '',
    script: item.script || '',
    scenes: Array.isArray(item.scenes) ? item.scenes : [],
    createdAt: item.created_at || item.createdAt || new Date().toISOString(),
  };
}

/**
 * Normalizes language identifiers ('English', 'en', 'EN', 'हिन्दी', 'hi', 'mr', etc.)
 * to lowercase two-letter codes: 'en' | 'hi' | 'mr'.
 */
export function normalizeLanguageCode(lang) {
  const val = String(lang || 'en').trim().toLowerCase();
  if (val === 'hi' || val === 'hindi' || val === 'हिन्दी' || val === 'हिंदी') return 'hi';
  if (val === 'mr' || val === 'marathi' || val === 'मराठी') return 'mr';
  return 'en';
}

export function getProxyImageUrl(imageUrl) {
  if (!imageUrl) return '';
  if (
    imageUrl.startsWith('data:') ||
    imageUrl.startsWith('blob:') ||
    imageUrl.includes('/videos/proxy-image')
  ) {
    return imageUrl;
  }
  return `${API_BASE_URL}/videos/proxy-image?url=${encodeURIComponent(imageUrl)}`;
}

export async function fetchVideos() {
  const { data } = await api.get('/videos');
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.videos)
      ? data.videos
      : Array.isArray(data?.data)
        ? data.data
        : [];
  return list.map(normalizeVideoRecord);
}

export async function generateVideoAssets({ prompt, language }) {
  const { data } = await api.post('/videos/generate-assets', {
    prompt,
    language,
  });
  return data;
}

export async function uploadRenderedVideo(videoId, videoBlob) {
  const formData = new FormData();
  formData.append('video', videoBlob, `video-${videoId}.mp4`);

  const { data } = await api.post(`/videos/${videoId}/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    timeout: 300000,
  });

  return data;
}

export async function deleteVideo(videoId) {
  const { data } = await api.delete(`/videos/${videoId}`);
  return data;
}

import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import { getProxyImageUrl } from '../services/api';

const FFMPEG_CORE_BASE_URL =
  'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';

let ffmpegInstance = null;
let loadPromise = null;

/**
 * Lazily loads the single-threaded @ffmpeg/core from jsDelivr via toBlobURL
 * so it works in Vite dev and production without COOP/COEP headers.
 */
async function getFFmpeg() {
  if (ffmpegInstance?.loaded) {
    return ffmpegInstance;
  }

  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = (async () => {
    const ffmpeg = new FFmpeg();
    const coreURL = await toBlobURL(
      `${FFMPEG_CORE_BASE_URL}/ffmpeg-core.js`,
      'text/javascript'
    );
    const wasmURL = await toBlobURL(
      `${FFMPEG_CORE_BASE_URL}/ffmpeg-core.wasm`,
      'application/wasm'
    );

    await ffmpeg.load({ coreURL, wasmURL });
    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();

  try {
    return await loadPromise;
  } catch (error) {
    loadPromise = null;
    throw error;
  }
}

function decodeBase64ToUint8Array(base64Input) {
  if (!base64Input) {
    throw new Error('Scene audio data is missing.');
  }

  const base64 = base64Input.includes(',')
    ? base64Input.split(',')[1]
    : base64Input;

  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i += 1) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function fetchImageBytes(scene, index) {
  const rawImageUrl = scene.imageUrl || scene.image_url || '';
  if (rawImageUrl) {
    const proxiedUrl = getProxyImageUrl(rawImageUrl);
    const response = await fetch(proxiedUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image for scene ${index + 1} (${response.status})`);
    }
    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  }

  const fallbackBase64 = scene.imageBase64 || scene.image_base64;
  if (fallbackBase64) {
    return decodeBase64ToUint8Array(fallbackBase64);
  }

  throw new Error(`Scene ${index + 1} image is missing.`);
}

async function safeDeleteFile(ffmpeg, filename) {
  try {
    await ffmpeg.deleteFile(filename);
  } catch {
    // Ignore missing virtual FS files during cleanup.
  }
}

/**
 * Stitches scenes ([{ imageUrl, audioBase64 }]) into a 720x1280 portrait MP4
 * entirely in the browser using FFmpeg.wasm.
 *
 * @param {Array} scenes
 * @param {(percent: number) => void} onProgress
 * @returns {Promise<{ blob: Blob, url: string }>}
 */
export async function renderScenesToMp4(scenes, onProgress) {
  if (!Array.isArray(scenes) || scenes.length === 0) {
    throw new Error('No scenes provided to render.');
  }

  const reportProgress = (value) => {
    if (typeof onProgress === 'function') {
      onProgress(Math.max(0, Math.min(100, Math.round(value))));
    }
  };

  reportProgress(2);
  const ffmpeg = await getFFmpeg();
  reportProgress(6);

  const totalScenes = scenes.length;
  const clipFiles = [];
  const tempFiles = [];
  let currentSceneIndex = 0;

  const handleProgress = ({ progress }) => {
    // FFmpeg emits progress in [0, 1] per exec call (occasionally slightly > 1).
    const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
    // Allocate 6%..90% across scene encoding, 90%..98% for concat.
    if (currentSceneIndex < totalScenes) {
      const slice = 84 / totalScenes;
      const pct = 6 + currentSceneIndex * slice + clamped * slice;
      reportProgress(pct);
    } else {
      const pct = 90 + clamped * 8;
      reportProgress(pct);
    }
  };

  ffmpeg.on('progress', handleProgress);

  try {
    for (let i = 0; i < totalScenes; i += 1) {
      currentSceneIndex = i;
      const scene = scenes[i];
      const imageFile = `scene_${i}.jpg`;
      const audioFile = `scene_${i}.mp3`;
      const clipFile = `scene_${i}.mp4`;

      const [imageBytes, audioBytes] = await Promise.all([
        fetchImageBytes(scene, i),
        Promise.resolve(
          decodeBase64ToUint8Array(
            scene.audioBase64 || scene.audio_base64 || scene.audio
          )
        ),
      ]);

      await ffmpeg.writeFile(imageFile, imageBytes);
      await ffmpeg.writeFile(audioFile, audioBytes);
      tempFiles.push(imageFile, audioFile, clipFile);

      await ffmpeg.exec([
        '-loop',
        '1',
        '-i',
        imageFile,
        '-i',
        audioFile,
        '-c:v',
        'libx264',
        '-tune',
        'stillimage',
        '-preset',
        'ultrafast',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-pix_fmt',
        'yuv420p',
        '-shortest',
        '-vf',
        'scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2',
        clipFile,
      ]);

      // Free input bytes immediately after encoding this clip
      await safeDeleteFile(ffmpeg, imageFile);
      await safeDeleteFile(ffmpeg, audioFile);

      clipFiles.push(clipFile);
      reportProgress(6 + ((i + 1) / totalScenes) * 84);
    }

    currentSceneIndex = totalScenes;
    const concatManifest = clipFiles.map((file) => `file '${file}'`).join('\n');
    await ffmpeg.writeFile('concat.txt', new TextEncoder().encode(concatManifest));
    tempFiles.push('concat.txt', 'final.mp4');

    await ffmpeg.exec([
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      'concat.txt',
      '-c',
      'copy',
      '-movflags',
      '+faststart',
      'final.mp4',
    ]);

    reportProgress(98);
    const outputData = await ffmpeg.readFile('final.mp4');
    const blob = new Blob([outputData.buffer], { type: 'video/mp4' });
    const url = URL.createObjectURL(blob);

    reportProgress(100);
    return { blob, url };
  } finally {
    ffmpeg.off('progress', handleProgress);
    await Promise.all(tempFiles.map((file) => safeDeleteFile(ffmpeg, file)));
  }
}

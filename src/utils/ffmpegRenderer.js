import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import { getProxyMediaUrl } from '../services/api';
import { renderCaptionOverlayPng } from './captionCanvas';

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

async function fetchMediaBytes(scene, index) {
  const rawMediaUrl =
    scene.mediaUrl || scene.media_url || scene.imageUrl || scene.image_url || '';

  if (rawMediaUrl) {
    const proxiedUrl = getProxyMediaUrl(rawMediaUrl);
    const response = await fetch(proxiedUrl);
    if (!response.ok) {
      throw new Error(
        `Failed to fetch media for scene ${index + 1} (${response.status})`
      );
    }
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const buffer = await response.arrayBuffer();
    return {
      bytes: new Uint8Array(buffer),
      detectedType: contentType.startsWith('video/')
        ? 'video'
        : contentType.startsWith('image/')
          ? 'image'
          : null,
    };
  }

  const fallbackBase64 = scene.imageBase64 || scene.image_base64;
  if (fallbackBase64) {
    return {
      bytes: decodeBase64ToUint8Array(fallbackBase64),
      detectedType: 'image',
    };
  }

  throw new Error(`Scene ${index + 1} media is missing.`);
}

async function safeDeleteFile(ffmpeg, filename) {
  try {
    await ffmpeg.deleteFile(filename);
  } catch {
    // Ignore missing virtual FS files during cleanup.
  }
}

function getKenBurnsFilter(sceneIndex) {
  if (sceneIndex % 2 === 0) {
    return "scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560,zoompan=z='min(zoom+0.0015,1.25)':d=300:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=720x1280:fps=25";
  }
  return "scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560,zoompan=z='max(1.25-0.0015*on,1.0)':d=300:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=720x1280:fps=25";
}

/**
 * Stitches scenes ([{ mediaType, mediaUrl, audioBase64, caption }]) into a 720x1280
 * portrait MP4 entirely in the browser using FFmpeg.wasm, with optional Devanagari-safe
 * PNG caption overlays rendered via HTML5 Canvas.
 *
 * @param {object} options
 * @param {Array} options.scenes
 * @param {'en' | 'hi' | 'mr'} [options.language='en']
 * @param {boolean} [options.showCaptions=true]
 * @param {(percent: number) => void} [options.onProgress]
 * @returns {Promise<{ blob: Blob, url: string }>}
 */
export async function renderVideoWithFFmpeg({
  scenes,
  language = 'en',
  showCaptions = true,
  onProgress,
}) {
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
    const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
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
      const audioFile = `scene_${i}.mp3`;
      const clipFile = `clip_${i}.mp4`;
      const captionText = typeof scene.caption === 'string' ? scene.caption.trim() : '';
      const hasCaption = Boolean(showCaptions && captionText);
      const captionFile = `caption_${i}.png`;

      const [{ bytes: mediaBytes, detectedType }, audioBytes, captionBytes] =
        await Promise.all([
          fetchMediaBytes(scene, i),
          Promise.resolve(
            decodeBase64ToUint8Array(
              scene.audioBase64 || scene.audio_base64 || scene.audio
            )
          ),
          hasCaption
            ? renderCaptionOverlayPng(captionText, language)
            : Promise.resolve(null),
        ]);

      const declaredType = scene.mediaType || scene.media_type;
      const mediaType =
        detectedType ||
        (declaredType === 'video' || declaredType === 'image'
          ? declaredType
          : scene.imageUrl || scene.image_url
            ? 'image'
            : 'video');

      await ffmpeg.writeFile(audioFile, audioBytes);
      tempFiles.push(audioFile, clipFile);

      if (hasCaption && captionBytes) {
        await ffmpeg.writeFile(captionFile, captionBytes);
        tempFiles.push(captionFile);
      }

      if (mediaType === 'video') {
        const videoFile = `scene_${i}.mp4`;
        await ffmpeg.writeFile(videoFile, mediaBytes);
        tempFiles.push(videoFile);

        if (hasCaption && captionBytes) {
          await ffmpeg.exec([
            '-stream_loop',
            '-1',
            '-i',
            videoFile,
            '-i',
            audioFile,
            '-i',
            captionFile,
            '-filter_complex',
            '[0:v]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1[bg];[bg][2:v]overlay=0:0[v]',
            '-map',
            '[v]',
            '-map',
            '1:a:0',
            '-r',
            '25',
            '-c:v',
            'libx264',
            '-preset',
            'ultrafast',
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            '-pix_fmt',
            'yuv420p',
            '-shortest',
            clipFile,
          ]);
        } else {
          await ffmpeg.exec([
            '-stream_loop',
            '-1',
            '-i',
            videoFile,
            '-i',
            audioFile,
            '-map',
            '0:v:0',
            '-map',
            '1:a:0',
            '-vf',
            'scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1',
            '-r',
            '25',
            '-c:v',
            'libx264',
            '-preset',
            'ultrafast',
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            '-pix_fmt',
            'yuv420p',
            '-shortest',
            clipFile,
          ]);
        }

        await safeDeleteFile(ffmpeg, videoFile);
      } else {
        const imageFile = `scene_${i}.jpg`;
        await ffmpeg.writeFile(imageFile, mediaBytes);
        tempFiles.push(imageFile);

        const kenBurnsFilter = getKenBurnsFilter(i);

        if (hasCaption && captionBytes) {
          await ffmpeg.exec([
            '-i',
            imageFile,
            '-i',
            audioFile,
            '-i',
            captionFile,
            '-filter_complex',
            `[0:v]${kenBurnsFilter}[bg];[bg][2:v]overlay=0:0[v]`,
            '-map',
            '[v]',
            '-map',
            '1:a:0',
            '-c:v',
            'libx264',
            '-preset',
            'ultrafast',
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            '-pix_fmt',
            'yuv420p',
            '-shortest',
            clipFile,
          ]);
        } else {
          await ffmpeg.exec([
            '-i',
            imageFile,
            '-i',
            audioFile,
            '-vf',
            kenBurnsFilter,
            '-c:v',
            'libx264',
            '-preset',
            'ultrafast',
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            '-pix_fmt',
            'yuv420p',
            '-shortest',
            clipFile,
          ]);
        }

        await safeDeleteFile(ffmpeg, imageFile);
      }

      await safeDeleteFile(ffmpeg, audioFile);
      if (hasCaption) {
        await safeDeleteFile(ffmpeg, captionFile);
      }

      clipFiles.push(clipFile);
      reportProgress(6 + ((i + 1) / totalScenes) * 84);
    }

    currentSceneIndex = totalScenes;
    const concatManifest = clipFiles.map((file) => `file '${file}'`).join('\n');
    await ffmpeg.writeFile('list.txt', new TextEncoder().encode(concatManifest));
    tempFiles.push('list.txt', 'final.mp4');

    await ffmpeg.exec([
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      'list.txt',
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

/**
 * Backwards-compatible wrapper for renderVideoWithFFmpeg.
 */
export async function renderScenesToMp4(scenes, onProgress) {
  return renderVideoWithFFmpeg({ scenes, onProgress });
}

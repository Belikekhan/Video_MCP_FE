const CANVAS_WIDTH = 720;
const CANVAS_HEIGHT = 1280;
const MAX_TEXT_WIDTH = 600;
const LINE_HEIGHT = 60;
const MAX_LINES = 4;
const PILL_PADDING_X = 24;
const PILL_PADDING_Y = 18;
const PILL_RADIUS = 20;
const PILL_CENTER_Y = 1010; // Lower-third safe zone (approx y 940-1080)

/**
 * Select the font specification for canvas rendering.
 * @param {'en' | 'hi' | 'mr'} language
 * @returns {string}
 */
function getCaptionFont(language) {
  if (language === 'hi' || language === 'mr') {
    return '700 44px "Noto Sans Devanagari", sans-serif';
  }
  return '800 44px "Inter", sans-serif';
}

/**
 * Wrap text into at most MAX_LINES lines fitting within MAX_TEXT_WIDTH.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} rawText
 * @returns {string[]}
 */
function wrapCaptionText(ctx, rawText) {
  const words = String(rawText || '')
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean);

  if (words.length === 0) return [];

  const lines = [];
  let currentLine = '';

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(candidate).width <= MAX_TEXT_WIDTH) {
      currentLine = candidate;
    } else if (!currentLine) {
      // Single long word exceeds MAX_TEXT_WIDTH: break cleanly by characters
      let slice = '';
      for (const ch of word) {
        if (ctx.measureText(slice + ch).width <= MAX_TEXT_WIDTH) {
          slice += ch;
        } else {
          if (slice) lines.push(slice);
          slice = ch;
        }
      }
      currentLine = slice;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }

    if (lines.length >= MAX_LINES) {
      break;
    }
  }

  if (currentLine && lines.length < MAX_LINES) {
    lines.push(currentLine);
  } else if (currentLine && lines.length === MAX_LINES) {
    // Indicate truncation if extra words didn't fit in 4 lines
    let last = lines[MAX_LINES - 1];
    while (last.length > 1 && ctx.measureText(`${last}...`).width > MAX_TEXT_WIDTH) {
      last = last.slice(0, -1);
    }
    lines[MAX_LINES - 1] = `${last}...`;
  }

  return lines.slice(0, MAX_LINES);
}

/**
 * Draw a rounded rectangle path compatible across all browsers.
 */
function drawRoundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Render a transparent 720x1280 PNG overlay containing natively shaped
 * English, Hindi, or Marathi caption text in the lower-third safe zone.
 *
 * @param {string} text
 * @param {'en' | 'hi' | 'mr'} [language='en']
 * @returns {Promise<Uint8Array>}
 */
export async function renderCaptionOverlayPng(text, language = 'en') {
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    throw new Error('Caption text cannot be empty.');
  }

  const font = getCaptionFont(language);

  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.load(font, cleanText);
    } catch {
      // Ignore font load errors and fall back to document.fonts.ready
    }
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to create 2D canvas context for caption rendering.');
  }

  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = wrapCaptionText(ctx, cleanText);
  if (lines.length === 0) {
    throw new Error('No caption lines produced.');
  }

  const maxMeasuredWidth = Math.max(
    ...lines.map((line) => ctx.measureText(line).width)
  );
  const textBlockHeight = lines.length * LINE_HEIGHT;

  const pillWidth = Math.min(
    CANVAS_WIDTH - 48,
    Math.ceil(maxMeasuredWidth + PILL_PADDING_X * 2)
  );
  const pillHeight = textBlockHeight + PILL_PADDING_Y * 2;
  const pillX = (CANVAS_WIDTH - pillWidth) / 2;
  const pillY = Math.min(
    CANVAS_HEIGHT - 120 - pillHeight,
    Math.round(PILL_CENTER_Y - pillHeight / 2)
  );

  // Draw rounded semi-transparent dark backdrop pill
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
  drawRoundedRectPath(ctx, pillX, pillY, pillWidth, pillHeight, PILL_RADIUS);
  ctx.fill();
  ctx.restore();

  // Draw crisp white text with subtle dark stroke and soft shadow
  const startY = pillY + PILL_PADDING_Y + LINE_HEIGHT / 2;
  const centerX = CANVAS_WIDTH / 2;

  for (let i = 0; i < lines.length; i += 1) {
    const y = startY + i * LINE_HEIGHT;
    const line = lines[i];

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
    ctx.strokeText(line, centerX, y);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(line, centerX, y);
    ctx.restore();
  }

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error('Canvas PNG export failed.')),
      'image/png'
    );
  });

  return new Uint8Array(await blob.arrayBuffer());
}

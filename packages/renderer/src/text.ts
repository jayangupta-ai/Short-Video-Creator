import type { TextVisuals } from '@shortcraft/shared';

// Canvas text layout & rendering. All font sizes are stored as fractions of
// canvas height so layouts are resolution-independent.

export interface TextRun {
  text: string;
  width: number;
}

export interface TextLine {
  runs: TextRun[];
  width: number;
}

export function applyFont(ctx: CanvasRenderingContext2D, visuals: TextVisuals, canvasHeight: number): number {
  const px = Math.max(8, visuals.fontSize * canvasHeight);
  const weight = String(visuals.fontWeight || 400);
  ctx.font = `${weight} ${px}px ${visuals.fontFamily}`;
  ctx.textAlign = visuals.align === 'left' ? 'left' : visuals.align === 'right' ? 'right' : 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = `${visuals.letterSpacing * (canvasHeight / 1080)}px`;
  return px;
}

export function resetFont(ctx: CanvasRenderingContext2D): void {
  ctx.letterSpacing = '0px';
}

export function splitWords(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

// Wrap words into lines measuring with `ctx` (font must already be applied).
export function wrapWords(ctx: CanvasRenderingContext2D, words: string[], maxWidth: number): TextLine[] {
  const lines: TextLine[] = [];
  let current: TextRun[] = [];
  let currentWidth = 0;
  const spaceWidth = ctx.measureText(' ').width;

  const flush = () => {
    if (current.length > 0) {
      lines.push({ runs: current, width: currentWidth });
      current = [];
      currentWidth = 0;
    }
  };

  for (const word of words) {
    const w = ctx.measureText(word).width;
    const gap = current.length > 0 ? spaceWidth : 0;
    if (currentWidth + gap + w > maxWidth && current.length > 0) flush();
    if (current.length > 0) currentWidth += spaceWidth;
    current.push({ text: word, width: w });
    currentWidth += w;
  }
  flush();
  return lines;
}

// Wrap text that may contain explicit newlines.
export function wrapTextBlock(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): TextLine[] {
  const lines: TextLine[] = [];
  for (const paragraph of text.split('\n')) {
    lines.push(...wrapWords(ctx, splitWords(paragraph), maxWidth));
  }
  return lines;
}

export interface CaptionDrawState {
  highlightIndex: number;
  dimPast: boolean;
  dimFuture: boolean;
}

// Draw a caption with word-level kinetic highlighting, TikTok-style.
export function drawCaptionedText(
  ctx: CanvasRenderingContext2D,
  lines: TextLine[],
  words: string[],
  cx: number,
  cy: number,
  lineHeightPx: number,
  visuals: TextVisuals,
  captionStyle: string,
  highlightColor: string,
  state: CaptionDrawState,
): void {
  const totalHeight = lines.length * lineHeightPx;
  const startY = cy - totalHeight / 2 + lineHeightPx / 2;

  let wordIndex = 0;
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li]!;
    const y = startY + li * lineHeightPx;
    let x = cx - line.width / 2;

    for (const run of line.runs) {
      const isActive = wordIndex === state.highlightIndex;
      const isPast = wordIndex < state.highlightIndex;
      const word = words[wordIndex] ?? run.text;

      ctx.globalAlpha = isPast && state.dimPast ? 0.45 : isActive ? 1 : state.dimFuture ? 0.5 : 1;

      if (isActive && captionStyle === 'chip') {
        const padX = visuals.fontSize * 26;
        const padY = visuals.fontSize * 9;
        const bw = run.width + padX * 2;
        const bh = lineHeightPx + padY * 2;
        ctx.save();
        roundRectPath(ctx, x - padX, y - bh / 2, bw, bh, visuals.chip?.radius ?? visuals.fontSize * 14);
        ctx.fillStyle = highlightColor;
        ctx.fill();
        ctx.restore();
      } else if (captionStyle === 'boxed') {
        ctx.save();
        roundRectPath(ctx, x - run.width / 2 - 12, y - lineHeightPx / 2 - 8, run.width + 24, lineHeightPx + 16, 10);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fill();
        ctx.restore();
      }

      if (visuals.stroke) {
        ctx.strokeStyle = visuals.stroke.color;
        ctx.lineWidth = visuals.stroke.width;
        ctx.lineJoin = 'round';
        ctx.strokeText(word, x + run.width / 2, y);
      }
      ctx.fillStyle = isActive ? highlightColor : visuals.color;
      if (isActive && captionStyle === 'neon') {
        ctx.shadowColor = highlightColor;
        ctx.shadowBlur = visuals.fontSize * 34;
      } else if (visuals.shadow) {
        ctx.shadowColor = visuals.shadow.color;
        ctx.shadowBlur = visuals.shadow.blur;
        ctx.shadowOffsetX = visuals.shadow.offsetX;
        ctx.shadowOffsetY = visuals.shadow.offsetY;
      }
      ctx.fillText(word, x + run.width / 2, y);
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;

      x += run.width + ctx.measureText(' ').width;
      wordIndex++;
    }
  }
  ctx.globalAlpha = 1;
}

// Draw a plain (non-caption) text block, centered at (cx, cy).
export function drawTextBlock(
  ctx: CanvasRenderingContext2D,
  lines: TextLine[],
  cx: number,
  cy: number,
  lineHeightPx: number,
  visuals: TextVisuals,
): void {
  const totalHeight = lines.length * lineHeightPx;
  const startY = cy - totalHeight / 2 + lineHeightPx / 2;

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li]!;
    const y = startY + li * lineHeightPx;
    const x = visuals.align === 'center' ? cx : visuals.align === 'left' ? cx - line.width / 2 : cx + line.width / 2;
    const text = line.runs.map((r) => r.text).join(' ');

    if (visuals.stroke) {
      ctx.strokeStyle = visuals.stroke.color;
      ctx.lineWidth = visuals.stroke.width;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, x, y);
    }
    if (visuals.shadow) {
      ctx.shadowColor = visuals.shadow.color;
      ctx.shadowBlur = visuals.shadow.blur;
      ctx.shadowOffsetX = visuals.shadow.offsetX;
      ctx.shadowOffsetY = visuals.shadow.offsetY;
    }
    ctx.fillStyle = visuals.color;
    ctx.fillText(text, x, y);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }
}

// Draw a rounded-rect chip behind a text block.
export function drawChip(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  blockWidth: number,
  blockHeight: number,
  color: string,
  radius: number,
  alpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  roundRectPath(ctx, cx - blockWidth / 2, cy - blockHeight / 2, blockWidth, blockHeight, radius);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

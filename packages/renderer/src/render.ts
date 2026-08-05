import type { AudioProps, Background, Layer, LayerType, Scene, VideoConfig } from '@shortcraft/shared';
import { wordTimings } from '@shortcraft/shared';
import { layerTransform } from './animations.js';
import { getMedia } from './media.js';
import { applyTransitionOverlay } from './transition.js';
import {
  applyFont,
  drawCaptionedText,
  drawChip,
  drawTextBlock,
  resetFont,
  splitWords,
  wrapTextBlock,
} from './text.js';

export interface SceneRenderOptions {
  time: number; // seconds within the scene
  config: VideoConfig;
}

// Draws one frame of a scene at a given time. Pure with respect to (scene, time):
// the same call path is used by the live preview and the exporter.
export function renderScene(canvas: HTMLCanvasElement, scene: Scene, options: SceneRenderOptions): void {
  const { time, config } = options;
  canvas.width = config.width;
  canvas.height = config.height;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.clearRect(0, 0, config.width, config.height);

  drawBackground(ctx, scene.background, time, config.width, config.height);

  for (const layer of scene.layers) {
    if (!layer.visible || layer.type === 'audio') continue;
    if (time < layer.start - 0.001 || time > layer.end + 0.001) continue;
    drawLayer(ctx, canvas, layer, time, config);
  }
}

function drawBackground(ctx: CanvasRenderingContext2D, background: Background, time: number, w: number, h: number): void {
  switch (background.type) {
    case 'solid': {
      ctx.fillStyle = background.color;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'gradient': {
      const rad = ((background.angle ?? 135) * Math.PI) / 180;
      const cx = w / 2;
      const cy = h / 2;
      const len = Math.max(w, h);
      const grad = ctx.createLinearGradient(cx - Math.cos(rad) * len, cy - Math.sin(rad) * len, cx + Math.cos(rad) * len, cy + Math.sin(rad) * len);
      grad.addColorStop(0, background.from);
      grad.addColorStop(1, background.to);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (background.animated) {
        // Soft drifting highlight that makes the background feel alive.
        const t = (time * 0.12) % (2 * Math.PI);
        const hx = w / 2 + Math.cos(t) * w * 0.35;
        const hy = h * 0.38 + Math.sin(t * 1.3) * h * 0.22;
        const glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, w * 0.55);
        glow.addColorStop(0, 'rgba(255,255,255,0.10)');
        glow.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
      }
      break;
    }
    case 'media': {
      const entry = getMedia(background.src);
      if (entry?.loaded) {
        drawCover(ctx, entry.el, 0, 0, w, h);
        if (background.dim > 0) {
          ctx.fillStyle = `rgba(0,0,0,${background.dim})`;
          ctx.fillRect(0, 0, w, h);
        }
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#1a1a1a');
        grad.addColorStop(1, '#000000');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      break;
    }
  }
}

function drawLayer(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  layer: Layer,
  time: number,
  config: VideoConfig,
): void {
  const transform = layerTransform(layer, time, { width: config.width, height: config.height });
  const { x, y, scale, rotation, opacity, blur, typewriterProgress } = transform;

  if (opacity <= 0.001) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.globalAlpha = opacity;
  if (blur > 0.5) ctx.filter = `blur(${blur}px)`;

  drawLayerBody(ctx, canvas, layer, time, config, typewriterProgress);

  ctx.restore();
  ctx.filter = 'none';
}

function drawLayerBody(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  layer: Layer,
  time: number,
  config: VideoConfig,
  typewriterProgress: number,
): void {
  switch (layer.type) {
    case 'caption': {
      drawCaptionLayer(ctx, layer, time, config, typewriterProgress);
      break;
    }
    case 'text': {
      drawTextLayer(ctx, layer, config, typewriterProgress);
      break;
    }
    case 'image':
    case 'video': {
      drawMediaLayer(ctx, layer, time, config);
      break;
    }
    case 'shape': {
      drawShapeLayer(ctx, layer, config);
      break;
    }
    default:
      break;
  }
}

function drawCaptionLayer(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  time: number,
  config: VideoConfig,
  typewriterProgress: number,
): void {
  const props = layer.props as Extract<Layer['props'], { type: 'caption' }>;
  const visuals = props.visuals;
  const text = props.text;
  const words = splitWords(text);
  if (words.length === 0) return;

  const fontPx = applyFont(ctx, visuals, config.height);
  const maxWidth = config.width * 0.9;
  const activeWindow = Math.max(0.5, layer.end - layer.start);
  const timings = wordTimings(text, activeWindow);
  const t = Math.min(activeWindow, time - layer.start);

  let highlightIndex = 0;
  for (let i = 0; i < timings.length; i++) {
    if (t >= timings[i]!.start) highlightIndex = i;
  }

  const visibleChars = Math.round(typewriterProgress * text.length);
  const truncated = typewriterProgress < 1 ? text.slice(0, visibleChars) : text;
  const truncatedWords = splitWords(truncated);

  const lines = wrapTextBlock(ctx, truncated, maxWidth);
  if (lines.length === 0) return;

  const lineHeightPx = fontPx * visuals.lineHeight;
  const highlightColor = props.caption.highlight?.color ?? visuals.color;

  drawCaptionedText(
    ctx,
    lines,
    truncatedWords,
    0,
    0,
    lineHeightPx,
    visuals,
    props.caption.captionStyle,
    highlightColor,
    { highlightIndex: Math.min(highlightIndex, Math.max(0, truncatedWords.length - 1)), dimPast: true, dimFuture: true },
  );
  resetFont(ctx);
}

function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  config: VideoConfig,
  typewriterProgress: number,
): void {
  const props = layer.props as Extract<Layer['props'], { type: 'text' }>;
  const visuals = props.visuals;
  const text = typewriterProgress < 1 ? props.text.slice(0, Math.round(typewriterProgress * props.text.length)) : props.text;
  if (!text.trim()) return;

  const fontPx = applyFont(ctx, visuals, config.height);
  const maxWidth = config.width * 0.9;
  const lines = wrapTextBlock(ctx, text, maxWidth);
  if (lines.length === 0) return;

  const lineHeightPx = fontPx * visuals.lineHeight;
  const totalHeight = lines.length * lineHeightPx;
  const widest = Math.max(...lines.map((l) => l.width));

  if (visuals.chip) {
    drawChip(
      ctx,
      0,
      0,
      widest + visuals.chip.paddingX * 2,
      totalHeight + visuals.chip.paddingY * 2,
      visuals.chip.color,
      visuals.chip.radius,
    );
  }

  drawTextBlock(ctx, lines, 0, 0, lineHeightPx, visuals);
  resetFont(ctx);
}

function drawMediaLayer(ctx: CanvasRenderingContext2D, layer: Layer, time: number, config: VideoConfig): void {
  const props = layer.props as Extract<Layer['props'], { type: 'image' | 'video' }>;
  const entry = getMedia(props.media.src);
  if (!entry?.loaded) {
    drawPlaceholder(ctx, config);
    return;
  }
  const boxW = layer.size.w * config.width;
  const boxH = layer.size.h * config.height;
  const radius = Math.min(props.media.radius, boxW / 2, boxH / 2);

  ctx.save();
  if (radius > 0) {
    ctx.beginPath();
    const r = radius;
    ctx.moveTo(-boxW / 2 + r, -boxH / 2);
    ctx.arcTo(boxW / 2, -boxH / 2, boxW / 2, boxH / 2, r);
    ctx.arcTo(boxW / 2, boxH / 2, -boxW / 2, boxH / 2, r);
    ctx.arcTo(-boxW / 2, boxH / 2, -boxW / 2, -boxH / 2, r);
    ctx.arcTo(-boxW / 2, -boxH / 2, boxW / 2, -boxH / 2, r);
    ctx.closePath();
    ctx.clip();
  }

  if (entry.kind === 'video') {
    const video = entry.el as HTMLVideoElement;
    const duration = video.duration || layer.end - layer.start;
    const target = layer.end - layer.start > 0 ? (time - layer.start) % Math.max(0.1, duration) : 0;
    if (video.readyState >= 2 && Math.abs(video.currentTime - target) > 0.06) {
      video.currentTime = target;
    }
    drawCover(ctx, video, -boxW / 2, -boxH / 2, boxW, boxH);
  } else {
    drawCover(ctx, entry.el as HTMLImageElement, -boxW / 2, -boxH / 2, boxW, boxH);
  }

  if (props.media.border) {
    ctx.strokeStyle = props.media.border.color;
    ctx.lineWidth = props.media.border.width;
    ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
  }
  ctx.restore();
}

function drawShapeLayer(ctx: CanvasRenderingContext2D, layer: Layer, config: VideoConfig): void {
  const props = layer.props as Extract<Layer['props'], { type: 'shape' }>;
  const boxW = layer.size.w * config.width;
  const boxH = layer.size.h * config.height;
  const s = props.shape;

  ctx.save();
  ctx.fillStyle = s.fill;
  if (s.stroke) {
    ctx.strokeStyle = s.stroke.color;
    ctx.lineWidth = s.stroke.width;
  }

  switch (s.kind) {
    case 'rect':
      ctx.beginPath();
      ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, Math.min(s.radius, boxW / 2));
      ctx.fill();
      if (s.stroke) ctx.stroke();
      break;
    case 'circle':
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(boxW, boxH) / 2, 0, Math.PI * 2);
      ctx.fill();
      if (s.stroke) ctx.stroke();
      break;
    case 'line':
      ctx.beginPath();
      ctx.moveTo(-boxW / 2, 0);
      ctx.lineTo(boxW / 2, 0);
      ctx.lineWidth = s.stroke?.width ?? Math.max(2, boxH);
      ctx.strokeStyle = s.fill;
      ctx.stroke();
      break;
    case 'triangle': {
      ctx.beginPath();
      ctx.moveTo(0, -boxH / 2);
      ctx.lineTo(boxW / 2, boxH / 2);
      ctx.lineTo(-boxW / 2, boxH / 2);
      ctx.closePath();
      ctx.fill();
      if (s.stroke) ctx.stroke();
      break;
    }
    case 'arrow': {
      const head = Math.min(boxW * 0.28, 60);
      ctx.beginPath();
      ctx.moveTo(-boxW / 2, 0);
      ctx.lineTo(boxW / 2 - head, 0);
      ctx.moveTo(boxW / 2 - head, -head * 0.5);
      ctx.lineTo(boxW / 2, 0);
      ctx.lineTo(boxW / 2 - head, head * 0.5);
      ctx.lineWidth = s.stroke?.width ?? Math.max(3, boxH * 0.12);
      ctx.strokeStyle = s.fill;
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

export function drawCover(ctx: CanvasRenderingContext2D, el: HTMLImageElement | HTMLVideoElement, x: number, y: number, w: number, h: number): void {
  const naturalW = el instanceof HTMLVideoElement ? el.videoWidth : el.width;
  const naturalH = el instanceof HTMLVideoElement ? el.videoHeight : el.height;
  if (naturalW === 0 || naturalH === 0) return;
  const ratio = Math.max(w / naturalW, h / naturalH);
  const dw = naturalW * ratio;
  const dh = naturalH * ratio;
  ctx.drawImage(el, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawPlaceholder(ctx: CanvasRenderingContext2D, config: VideoConfig): void {
  const grad = ctx.createLinearGradient(0, 0, config.width, config.height);
  grad.addColorStop(0, '#2a2a2a');
  grad.addColorStop(1, '#1a1a1a');
  ctx.fillStyle = grad;
  ctx.fillRect(-config.width / 2, -config.height / 2, config.width, config.height);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.font = '600 32px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Loading media…', 0, 0);
}

// ---------------------------------------------------------------------------
// Timeline helpers
// ---------------------------------------------------------------------------

export interface SceneRange {
  scene: Scene;
  index: number;
  start: number;
  end: number;
}

export function buildTimeline(scenes: Scene[]): SceneRange[] {
  const ranges: SceneRange[] = [];
  let cursor = 0;
  scenes.forEach((scene, index) => {
    ranges.push({ scene, index, start: cursor, end: cursor + scene.duration });
    cursor += scene.duration;
  });
  return ranges;
}

export function totalDuration(scenes: Scene[]): number {
  return scenes.reduce((a, s) => a + s.duration, 0);
}

export function sceneAtTime(scenes: Scene[], globalTime: number): { scene: Scene; index: number; sceneTime: number; globalTime: number } | null {
  let cursor = 0;
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i]!;
    if (globalTime >= cursor && globalTime < cursor + scene.duration) {
      return { scene, index: i, sceneTime: globalTime - cursor, globalTime };
    }
    cursor += scene.duration;
  }
  return null;
}

export function audioLayersForScene(scene: Scene): { layer: Layer; props: AudioProps }[] {
  return scene.layers
    .filter((l) => l.type === 'audio')
    .map((layer) => {
      const props = layer.props as Extract<Layer['props'], { type: 'audio' }>;
      return { layer, props: props.audio };
    });
}

// Renders a frame at a global timeline position, including scene transitions.
// `prevCanvas` is a reusable scratch canvas; pass one to avoid re-allocation.
export function renderGlobalFrame(
  canvas: HTMLCanvasElement,
  scenes: Scene[],
  globalTime: number,
  config: VideoConfig,
  prevCanvas?: HTMLCanvasElement,
): void {
  const hit = sceneAtTime(scenes, globalTime);
  if (!hit) {
    canvas.width = config.width;
    canvas.height = config.height;
    canvas.getContext('2d', { alpha: false })!.fillStyle = '#000';
    canvas.getContext('2d', { alpha: false })!.fillRect(0, 0, config.width, config.height);
    return;
  }

  renderScene(canvas, hit.scene, { time: hit.sceneTime, config });

  const transition = hit.scene.transition;
  if (hit.index > 0 && transition.duration > 0 && hit.sceneTime < transition.duration) {
    const prevScene = scenes[hit.index - 1]!;
    const scratch = prevCanvas ?? document.createElement('canvas');
    renderScene(scratch, prevScene, { time: Math.max(0, prevScene.duration - 0.001), config });
    const ctx = canvas.getContext('2d', { alpha: false })!;
    applyTransitionOverlay(ctx, scratch, hit.sceneTime / transition.duration, transition.type, config.width, config.height);
  }
}

export const LAYER_TYPES: LayerType[] = ['caption', 'text', 'image', 'video', 'shape', 'audio'];

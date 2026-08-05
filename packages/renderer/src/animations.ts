import type { AnchorPosition, AnimationType, Layer } from '@shortcraft/shared';
import { ease } from './easing.js';

// Computes the per-frame visual transform of a layer from its animation spec.
// The same function drives live preview and frame-accurate export.

export interface LayerTransform {
  x: number; // canvas px
  y: number;
  scale: number;
  rotation: number; // degrees
  opacity: number;
  blur: number; // px
  typewriterProgress: number; // 0..1
}

interface TransformDelta {
  x?: number;
  y?: number;
  scale?: number;
  opacity?: number;
  blur?: number;
  typewriter?: boolean;
}

const ANCHOR_BASES: Record<AnchorPosition, { x: number; y: number }> = {
  center: { x: 0.5, y: 0.5 },
  top: { x: 0.5, y: 0.16 },
  bottom: { x: 0.5, y: 0.85 },
  'upper-third': { x: 0.5, y: 0.34 },
  'lower-third': { x: 0.5, y: 0.72 },
  'center-bottom': { x: 0.5, y: 0.62 },
  left: { x: 0.24, y: 0.5 },
  right: { x: 0.76, y: 0.5 },
};

const ENTER_FROM: Record<AnimationType, TransformDelta> = {
  none: {},
  fade: { opacity: 0 },
  'slide-up': { y: 90 },
  'slide-down': { y: -90 },
  'slide-left': { x: 110 },
  'slide-right': { x: -110 },
  'zoom-in': { scale: 0.55 },
  'zoom-out': { scale: 1.5 },
  pop: { scale: 0.35, opacity: 0.2 },
  rise: { y: 80, opacity: 0 },
  'blur-in': { blur: 24 },
  typewriter: { typewriter: true },
};

const EXIT_TO: Record<AnimationType, TransformDelta> = {
  none: {},
  fade: { opacity: 0 },
  'slide-up': { y: -90 },
  'slide-down': { y: 90 },
  'slide-left': { x: -110 },
  'slide-right': { x: 110 },
  'zoom-in': { scale: 0.55 },
  'zoom-out': { scale: 1.5 },
  pop: { scale: 0.5, opacity: 0 },
  rise: { y: -70, opacity: 0 },
  'blur-in': { blur: 24 },
  typewriter: { opacity: 0 },
};

function applyDelta(base: LayerTransform, delta: TransformDelta, amount: number): void {
  // amount is (1 - eased progress); at amount=1 the delta is fully applied.
  if (delta.x !== undefined) base.x += delta.x * amount;
  if (delta.y !== undefined) base.y += delta.y * amount;
  if (delta.scale !== undefined) base.scale *= 1 + (delta.scale - 1) * amount;
  if (delta.opacity !== undefined) base.opacity *= 1 + (delta.opacity - 1) * amount;
  if (delta.blur !== undefined) base.blur = delta.blur * amount;
}

export function anchorPoint(layer: Layer, canvasWidth: number, canvasHeight: number): { x: number; y: number } {
  const base = ANCHOR_BASES[layer.layout.anchor] ?? ANCHOR_BASES.center!;
  return {
    x: base.x * canvasWidth + layer.layout.offsetX * canvasWidth,
    y: base.y * canvasHeight + layer.layout.offsetY * canvasHeight,
  };
}

export function layerTransform(layer: Layer, time: number, size: { width: number; height: number }): LayerTransform {
  const anchor = anchorPoint(layer, size.width, size.height);
  const transform: LayerTransform = {
    x: anchor.x,
    y: anchor.y,
    scale: 1,
    rotation: layer.rotation,
    opacity: layer.opacity,
    blur: 0,
    typewriterProgress: 1,
  };

  const enter = layer.animation.enter;
  const exit = layer.animation.exit;

  if (enter.type !== 'none' && enter.duration > 0) {
    const t = (time - layer.start) / enter.duration;
    if (t < 1) {
      const p = ease(enter.easing, Math.max(0, t));
      applyDelta(transform, ENTER_FROM[enter.type] ?? {}, 1 - p);
      if (ENTER_FROM[enter.type]?.typewriter) transform.typewriterProgress = p;
    }
  }

  if (exit.type !== 'none' && exit.duration > 0) {
    const t = (layer.end - time) / exit.duration;
    if (t < 1) {
      const p = ease(exit.easing, Math.max(0, t));
      applyDelta(transform, EXIT_TO[exit.type] ?? {}, 1 - p);
    }
  }

  // Emphasis effects run continuously.
  switch (layer.animation.emphasis) {
    case 'pulse':
      transform.scale *= 1 + 0.06 * Math.sin(time * 6);
      break;
    case 'shake':
      transform.x += 5 * Math.sin(time * 42);
      break;
    case 'bounce':
      transform.y -= Math.abs(Math.sin(time * 5)) * 14;
      break;
    default:
      break;
  }

  return transform;
}

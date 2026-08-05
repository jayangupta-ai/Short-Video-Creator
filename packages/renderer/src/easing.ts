import type { Easing } from '@shortcraft/shared';

// Easing functions used by animation presets. Each takes a normalized
// progress value (0..1) and returns an eased value.

const c1 = 1.70158;
const c2 = c1 * 1.525;
const c3 = c1 + 1;

function easeInCubic(t: number): number {
  return t * t * t;
}
function easeOutCubic(t: number): number {
  const u = t - 1;
  return u * u * u + 1;
}
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
function easeOutElastic(t: number): number {
  if (t === 0 || t === 1) return t;
  const u = t - 1;
  return Math.pow(2, -10 * u) * Math.sin((u * 2 * Math.PI) / 0.35) + 1;
}
function easeOutBounce(t: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) {
    const u = t - 1.5 / d1;
    return n1 * u * u + 0.75;
  }
  if (t < 2.5 / d1) {
    const u = t - 2.25 / d1;
    return n1 * u * u + 0.9375;
  }
  const u = t - 2.625 / d1;
  return n1 * u * u + 0.984375;
}

const EASERS: Record<Easing, (t: number) => number> = {
  linear: (t) => t,
  easeIn: easeInCubic,
  easeOut: easeOutCubic,
  easeInOut: easeInOutCubic,
  elastic: easeOutElastic,
  bounce: easeOutBounce,
};

export function ease(easing: Easing, progress: number): number {
  const clamped = Math.min(1, Math.max(0, progress));
  return EASERS[easing]!(clamped);
}

export function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

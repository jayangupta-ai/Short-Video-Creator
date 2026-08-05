import type { TransitionType } from '@shortcraft/shared';

// Composites two pre-rendered frames to produce a scene transition.
// `progress` is 0..1 across the transition window.

export function composeTransition(
  ctx: CanvasRenderingContext2D,
  next: CanvasImageSource,
  prev: CanvasImageSource,
  progress: number,
  type: TransitionType,
  width: number,
  height: number,
): void {
  const t = Math.min(1, Math.max(0, progress));
  switch (type) {
    case 'fade': {
      ctx.drawImage(next, 0, 0);
      ctx.globalAlpha = 1 - t;
      ctx.drawImage(prev, 0, 0);
      ctx.globalAlpha = 1;
      break;
    }
    case 'slide-left': {
      ctx.drawImage(next, 0, 0);
      ctx.globalAlpha = Math.min(1, 1.4 - t * 0.4);
      ctx.drawImage(prev, -t * width, 0);
      ctx.globalAlpha = 1;
      break;
    }
    case 'slide-up': {
      ctx.drawImage(next, 0, 0);
      ctx.globalAlpha = Math.min(1, 1.4 - t * 0.4);
      ctx.drawImage(prev, 0, -t * height);
      ctx.globalAlpha = 1;
      break;
    }
    case 'zoom': {
      ctx.drawImage(next, 0, 0);
      ctx.save();
      ctx.globalAlpha = 1 - t;
      const scale = 1.12 - t * 0.12;
      ctx.translate(width / 2, height / 2);
      ctx.scale(scale, scale);
      ctx.translate(-width / 2, -height / 2);
      ctx.drawImage(prev, 0, 0);
      ctx.restore();
      ctx.globalAlpha = 1;
      break;
    }
    case 'wipe': {
      ctx.drawImage(next, 0, 0);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width * t, height);
      ctx.clip();
      ctx.drawImage(prev, 0, 0);
      ctx.restore();
      break;
    }
    case 'none':
    default: {
      ctx.drawImage(next, 0, 0);
      break;
    }
  }
}

// Variant that assumes the *next* frame is already drawn on `ctx` and only
// layers the outgoing `prev` frame on top with the transition effect. Avoids
// drawing a canvas onto itself.
export function applyTransitionOverlay(
  ctx: CanvasRenderingContext2D,
  prev: CanvasImageSource,
  progress: number,
  type: TransitionType,
  width: number,
  height: number,
): void {
  const t = Math.min(1, Math.max(0, progress));
  switch (type) {
    case 'fade': {
      ctx.globalAlpha = 1 - t;
      ctx.drawImage(prev, 0, 0);
      ctx.globalAlpha = 1;
      break;
    }
    case 'slide-left': {
      ctx.globalAlpha = Math.min(1, 1.4 - t * 0.4);
      ctx.drawImage(prev, -t * width, 0);
      ctx.globalAlpha = 1;
      break;
    }
    case 'slide-up': {
      ctx.globalAlpha = Math.min(1, 1.4 - t * 0.4);
      ctx.drawImage(prev, 0, -t * height);
      ctx.globalAlpha = 1;
      break;
    }
    case 'zoom': {
      ctx.save();
      ctx.globalAlpha = 1 - t;
      const scale = 1.12 - t * 0.12;
      ctx.translate(width / 2, height / 2);
      ctx.scale(scale, scale);
      ctx.translate(-width / 2, -height / 2);
      ctx.drawImage(prev, 0, 0);
      ctx.restore();
      ctx.globalAlpha = 1;
      break;
    }
    case 'wipe': {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width * (1 - t), height);
      ctx.clip();
      ctx.drawImage(prev, 0, 0);
      ctx.restore();
      break;
    }
    case 'none':
    default:
      break;
  }
}

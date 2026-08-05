// Caching registry for HTMLImageElement / HTMLVideoElement so media loads
// happen once and are reused across preview frames and export.

export type MediaKind = 'image' | 'video';

interface MediaEntry {
  el: HTMLImageElement | HTMLVideoElement;
  kind: MediaKind;
  loaded: boolean;
  error?: string;
}

const cache = new Map<string, MediaEntry>();
const pending = new Map<string, Promise<void>>();

function loadImage(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function loadVideo(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.crossOrigin = 'anonymous';
    video.onloadeddata = () => {
      video.currentTime = 0;
      resolve();
    };
    video.onerror = () => reject(new Error(`Failed to load video: ${src}`));
    video.src = src;
  });
}

export function kindFromSrc(src: string): MediaKind {
  return /\.(mp4|webm|ogg|mov)(\?|#|$)/i.test(src) ? 'video' : 'image';
}

export function getMedia(src: string): MediaEntry | undefined {
  return cache.get(src);
}

export function ensureMedia(src: string): Promise<MediaEntry> {
  const existing = cache.get(src);
  if (existing) {
    if (existing.loaded) return Promise.resolve(existing);
    const p = pending.get(src);
    if (p) return p.then(() => cache.get(src)!);
  }

  const kind = kindFromSrc(src);
  const entry: MediaEntry = {
    el: kind === 'video' ? document.createElement('video') : new Image(),
    kind,
    loaded: false,
  };
  if (kind === 'video') {
    const video = entry.el as HTMLVideoElement;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.crossOrigin = 'anonymous';
  } else {
    (entry.el as HTMLImageElement).crossOrigin = 'anonymous';
  }

  cache.set(src, entry);

  const task = (kind === 'image' ? loadImage(src) : loadVideo(src))
    .then(() => {
      entry.loaded = true;
      pending.delete(src);
    })
    .catch((err) => {
      entry.error = String(err?.message ?? err);
      pending.delete(src);
    });
  pending.set(src, task);
  return task.then(() => entry);
}

export function revokeMedia(blobUrls: string[]): void {
  for (const url of blobUrls) {
    cache.delete(url);
    try {
      URL.revokeObjectURL(url);
    } catch {
      /* noop */
    }
  }
}

export function clearMediaCache(): void {
  for (const entry of cache.values()) {
    if (entry.el instanceof HTMLVideoElement) {
      entry.el.pause();
      entry.el.removeAttribute('src');
    }
  }
  cache.clear();
  pending.clear();
}

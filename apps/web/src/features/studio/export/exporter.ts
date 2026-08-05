import type { Project, VideoConfig } from '@shortcraft/shared';
import { getStylePreset } from '@shortcraft/shared';
import { AudioEngine, decodeAudio, ensureFonts, fontsForPreset, renderGlobalFrame, totalDuration } from '@shortcraft/renderer';

export interface ExportOptions {
  config: VideoConfig;
  videoBitrate: number;
  audioBitrate: number;
  mimeType: string;
}

export interface ExportResult {
  blob: Blob;
  url: string;
  mimeType: string;
}

export function pickMimeType(): string {
  const candidates = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c)) return c;
  }
  return 'video/webm';
}

export function isMp4(mimeType: string): boolean {
  return mimeType.startsWith('video/mp4');
}

export async function exportVideo(
  project: Project,
  options: ExportOptions,
  onProgress: (progress: number, label: string) => void,
): Promise<ExportResult> {
  const { config, mimeType, videoBitrate, audioBitrate } = options;
  const duration = totalDuration(project.scenes);
  const fps = config.fps;

  const canvas = document.createElement('canvas');
  canvas.width = config.width;
  canvas.height = config.height;

  await ensureFonts(fontsForPreset(getStylePreset(project.styleId)));

  const audioCtx = new AudioContext({ latencyHint: 'playback' });
  const dest = audioCtx.createMediaStreamDestination();
  const engine = new AudioEngine(dest);
  await engine.resume();

  // Preload all audio buffers so scheduling is instant.
  const clips = engine.buildSchedule(project.scenes);
  onProgress(0.01, 'Loading audio…');
  await Promise.all(clips.map((c) => decodeAudio(audioCtx, c.src).catch(() => undefined)));

  // Lead audio by a small offset so the first frames aren't cut off.
  const LEAD_MS = 180;
  const ctxStart = audioCtx.currentTime + LEAD_MS / 1000;
  const scheduled: Array<{ stop: () => void }> = [];
  for (const clip of clips) {
    try {
      const handle = await engine.playClip(clip, ctxStart + clip.start);
      scheduled.push(handle);
    } catch {
      /* skip */
    }
  }

  const canvasStream = canvas.captureStream(fps);
  const audioTrack = dest.stream.getAudioTracks()[0];
  if (audioTrack) canvasStream.addTrack(audioTrack);

  const recorder = new MediaRecorder(canvasStream, {
    mimeType,
    videoBitsPerSecond: videoBitrate,
    audioBitsPerSecond: audioBitrate,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  const prevCanvas = document.createElement('canvas');
  const start = performance.now() + LEAD_MS;
  let lastFrame = -1;

  recorder.start(250);

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = (performance.now() - start) / 1000;
      const t = Math.min(Math.max(0, elapsed), duration);
      const frameIndex = Math.floor(t * fps);

      if (frameIndex !== lastFrame) {
        lastFrame = frameIndex;
        renderGlobalFrame(canvas, project.scenes, t, config, prevCanvas);
        onProgress(t / duration, `Rendering ${Math.floor(t)}s of ${Math.floor(duration)}s`);
      }

      if (t >= duration) {
        // Let the recorder flush the final tail.
        setTimeout(() => {
          recorder.stop();
          resolve();
        }, 350);
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  for (const h of scheduled) h.stop();
  const blob = await done;

  engine.close();
  await audioCtx.close().catch(() => undefined);

  return { blob, url: URL.createObjectURL(blob), mimeType };
}

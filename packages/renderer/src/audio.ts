import type { Scene } from '@shortcraft/shared';

// Web Audio helpers for narration and music layers. Used both by the live
// preview (playback through speakers) and the exporter (record a MediaStream).

export interface ScheduledClip {
  src: string;
  start: number; // global seconds
  duration: number; // seconds to play (0 = full buffer, looped)
  volume: number;
  fadeIn: number;
  fadeOut: number;
  loop: boolean;
}

const bufferCache = new Map<string, AudioBuffer>();

export function decodeAudio(ctx: AudioContext, src: string): Promise<AudioBuffer> {
  const cached = bufferCache.get(src);
  if (cached) return Promise.resolve(cached);
  return fetch(src)
    .then((res) => {
      if (!res.ok) throw new Error(`Audio request failed: ${src}`);
      return res.arrayBuffer();
    })
    .then((data) => ctx.decodeAudioData(data))
    .then((buffer) => {
      bufferCache.set(src, buffer);
      return buffer;
    });
}

export interface AudioEngineOptions {
  destination?: AudioNode | null; // e.g. MediaStreamAudioDestinationNode (default: speakers)
}

export class AudioEngine {
  readonly ctx: AudioContext;
  private master: GainNode;
  private destination: AudioNode;

  constructor(destination?: AudioNode | null) {
    this.ctx = new AudioContext({ latencyHint: 'playback' });
    this.master = this.ctx.createGain();
    this.destination = destination ?? this.ctx.destination;
    this.master.connect(this.destination);
  }

  get currentTime(): number {
    return this.ctx.currentTime;
  }

  setMuted(muted: boolean): void {
    const target = muted ? 0 : 1;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.01);
  }

  async resume(): Promise<void> {
    if (this.ctx.state !== 'running') await this.ctx.resume();
  }

  async playClip(
    clip: ScheduledClip,
    ctxStartTime: number,
  ): Promise<{ stop: () => void; done: Promise<void> }> {
    const buffer = await decodeAudio(this.ctx, clip.src);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = clip.loop;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, ctxStartTime);

    const effectiveDuration = clip.duration > 0 ? Math.min(clip.duration, buffer.duration) : buffer.duration;
    const fadeIn = Math.min(clip.fadeIn, effectiveDuration / 2);
    const fadeOut = Math.min(clip.fadeOut, effectiveDuration / 2);

    if (fadeIn > 0) {
      gain.gain.linearRampToValueAtTime(clip.volume, ctxStartTime + fadeIn);
    } else {
      gain.gain.setValueAtTime(clip.volume, ctxStartTime);
    }
    if (clip.loop) {
      gain.gain.setValueAtTime(clip.volume, ctxStartTime + effectiveDuration);
    } else {
      gain.gain.setValueAtTime(clip.volume, ctxStartTime + Math.max(0, effectiveDuration - fadeOut));
      gain.gain.linearRampToValueAtTime(0, ctxStartTime + effectiveDuration);
    }

    source.connect(gain);
    gain.connect(this.master);
    source.start(ctxStartTime);

    const done = new Promise<void>((resolve) => {
      source.onended = () => resolve();
    });

    return {
      stop: () => {
        try {
          source.onended = null;
          gain.gain.cancelScheduledValues(this.ctx.currentTime);
          gain.gain.setValueAtTime(0, this.ctx.currentTime);
          source.stop();
        } catch {
          /* already stopped */
        }
      },
      done,
    };
  }

  // Schedule every audio layer across the full project timeline.
  buildSchedule(scenes: Scene[]): ScheduledClip[] {
    const clips: ScheduledClip[] = [];
    let cursor = 0;
    for (const scene of scenes) {
      for (const layer of scene.layers) {
        if (layer.type !== 'audio') continue;
        const props = layer.props as Extract<Scene['layers'][number]['props'], { type: 'audio' }>;
        clips.push({
          src: props.audio.src,
          start: cursor + layer.start,
          duration: Math.max(0, layer.end - layer.start),
          volume: props.audio.volume,
          fadeIn: props.audio.fadeIn,
          fadeOut: props.audio.fadeOut,
          loop: props.audio.loop,
        });
      }
      cursor += scene.duration;
    }
    return clips;
  }

  close(): void {
    void this.ctx.close().catch(() => undefined);
  }
}

import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { Project, VideoConfig } from '@shortcraft/shared';
import { getStylePreset } from '@shortcraft/shared';
import { AudioEngine, ensureFonts, fontsForPreset, renderGlobalFrame, sceneAtTime, totalDuration } from '@shortcraft/renderer';
import { useStudio } from '../../../state/studioStore';
import { registerPlayer } from './controller';

function previewConfig(config: VideoConfig): VideoConfig {
  const targetWidth = 520;
  const scale = Math.min(1, targetWidth / config.width);
  return {
    ...config,
    width: Math.round(config.width * scale),
    height: Math.round(config.height * scale),
  };
}

export function usePlayer(project: Project | null) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const activeSourcesRef = useRef<Array<{ stop: () => void }>>([]);
  const rafRef = useRef<number | null>(null);
  const startWallRef = useRef(0);
  const startTimeRef = useRef(0);
  const playingRef = useRef(false);
  const mutedRef = useRef(false);

  const playing = useStudio((s) => s.playing);
  const setPlaying = useStudio((s) => s.setPlaying);
  const setCurrentTime = useStudio((s) => s.setCurrentTime);

  const config = useMemo(() => (project ? previewConfig(project.videoConfig) : null), [project?.videoConfig]);
  const duration = useMemo(() => (project ? totalDuration(project.scenes) : 0), [project?.scenes]);

  const drawFrame = useCallback(
    (time: number) => {
      const canvas = canvasRef.current;
      const state = useStudio.getState();
      const proj = state.current ?? project;
      if (!canvas || !proj || !config) return;
      if (!prevCanvasRef.current) prevCanvasRef.current = document.createElement('canvas');
      renderGlobalFrame(canvas, proj.scenes, time, config, prevCanvasRef.current);
    },
    [config, project],
  );

  const stopAudio = useCallback(() => {
    for (const source of activeSourcesRef.current) source.stop();
    activeSourcesRef.current = [];
  }, []);

  const syncAudio = useCallback(
    (startGlobal: number) => {
      const state = useStudio.getState();
      const proj = state.current ?? project;
      if (!proj) return;

      stopAudio();
      if (mutedRef.current) return;

      const hasAudio = proj.scenes.some((s) => s.layers.some((l) => l.type === 'audio'));
      if (!hasAudio) return;

      if (!audioRef.current) audioRef.current = new AudioEngine();
      const engine = audioRef.current;
      void engine.resume();
      const clips = engine.buildSchedule(proj.scenes);
      const now = engine.ctx.currentTime;

      for (const clip of clips) {
        const clipEnd = clip.start + (clip.duration || clip.loop ? Infinity : clip.duration);
        if (clipEnd < startGlobal) continue;
        const when = now + Math.max(0, clip.start - startGlobal);
        void engine.playClip(clip, when).then((handle) => activeSourcesRef.current.push(handle));
      }
    },
    [project, stopAudio],
  );

  const stopPlayback = useCallback(() => {
    playingRef.current = false;
    setPlaying(false);
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    stopAudio();
  }, [setPlaying, stopAudio]);

  const seek = useCallback(
    (time: number) => {
      const clamped = Math.min(duration, Math.max(0, time));
      startTimeRef.current = clamped;
      startWallRef.current = performance.now();
      setCurrentTime(clamped);
      drawFrame(clamped);
      if (playingRef.current) syncAudio(clamped);
    },
    [duration, setCurrentTime, drawFrame, syncAudio],
  );

  const play = useCallback(() => {
    const state = useStudio.getState();
    const proj = state.current ?? project;
    if (!proj || duration <= 0) return;

    void ensureFonts(fontsForPreset(getStylePreset(proj.styleId)));

    const t = state.currentTime;
    if (t >= duration - 0.05) {
      // Replay from the start.
      startTimeRef.current = 0;
      startWallRef.current = performance.now();
      setCurrentTime(0);
      syncAudio(0);
    } else {
      startTimeRef.current = t;
      startWallRef.current = performance.now();
      syncAudio(t);
    }

    playingRef.current = true;
    setPlaying(true);

    const frame = (now: number) => {
      if (!playingRef.current) return;
      const elapsed = (now - startWallRef.current) / 1000;
      const t2 = startTimeRef.current + elapsed;
      if (t2 >= duration) {
        drawFrame(duration);
        setCurrentTime(duration);
        stopPlayback();
        return;
      }
      drawFrame(t2);
      setCurrentTime(t2);
      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);
  }, [duration, drawFrame, setCurrentTime, setPlaying, stopPlayback, syncAudio, project]);

  const pause = useCallback(() => {
    playingRef.current = false;
    setPlaying(false);
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    stopAudio();
  }, [setPlaying, stopAudio]);

  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current;
    if (audioRef.current) {
      audioRef.current.setMuted(mutedRef.current);
    }
    return mutedRef.current;
  }, []);

  // Reset when the project changes.
  useEffect(() => {
    startTimeRef.current = 0;
    startWallRef.current = performance.now();
    stopPlayback();
    setCurrentTime(0);
    // Render the first frame so the canvas isn't blank on load.
    requestAnimationFrame(() => drawFrame(0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id]);

  // Expose a stable API to the rest of the UI (timeline, scene list).
  useEffect(() => {
    registerPlayer({ seek, play, pause });
    return () => registerPlayer(null);
  }, [seek, play, pause]);

  useEffect(() => {
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      stopAudio();
      audioRef.current?.close();
      audioRef.current = null;
    };
  }, [stopAudio]);

  return {
    canvasRef,
    play,
    pause,
    seek,
    toggleMute,
    stopPlayback,
    duration,
    playing,
    config,
  };
}

export { sceneAtTime };

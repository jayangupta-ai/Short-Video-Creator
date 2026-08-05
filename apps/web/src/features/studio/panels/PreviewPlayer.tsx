import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { Project } from '@shortcraft/shared';
import { useStudio } from '../../../state/studioStore';
import { usePlayer } from '../player/usePlayer';

function fmt(t: number): string {
  if (!isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function PreviewPlayer({ project }: { project: Project }) {
  const { canvasRef, play, pause, seek, toggleMute, duration, playing, config } = usePlayer(project);
  const currentTime = useStudio((s) => s.currentTime);
  const [muted, setMuted] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragValue = useRef(0);

  const handleToggle = () => {
    if (playing) pause();
    else void play();
  };

  const handleSeek = (value: number) => {
    dragValue.current = value;
    seek(value);
  };

  useEffect(() => {
    if (!dragging) dragValue.current = currentTime;
  }, [currentTime, dragging]);

  const shown = dragging ? dragValue.current : currentTime;

  return (
    <div className="flex h-full flex-col">
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black/60">
        <canvas
          ref={canvasRef}
          style={{ aspectRatio: `${config?.width ?? 9}/${config?.height ?? 16}` }}
          className="h-full max-h-full w-auto max-w-full rounded-xl shadow-2xl"
        />
      </div>

      <div className="space-y-2 px-4 pb-4 pt-3">
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.02}
          value={shown}
          onChange={(e) => {
            setDragging(true);
            handleSeek(Number(e.target.value));
          }}
          onPointerUp={() => setDragging(false)}
          className="w-full"
          aria-label="Timeline scrubber"
        />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              onClick={handleToggle}
              className="flex size-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-pink-500"
              aria-label={playing ? 'Pause' : 'Play'}
            >
              {playing ? <Pause className="size-4" /> : <Play className="size-4 translate-x-[1px]" />}
            </button>
            <button
              onClick={() => setMuted(toggleMute())}
              className="ml-1 flex size-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-white/8 hover:text-white"
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </button>
          </div>
          <span className="text-xs tabular-nums text-gray-500">
            {fmt(shown)} / {fmt(duration)}
          </span>
        </div>
      </div>
    </div>
  );
}

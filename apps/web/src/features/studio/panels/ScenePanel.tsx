import { Eye, EyeOff } from 'lucide-react';
import type { Scene } from '@shortcraft/shared';
import { useStudio } from '../../../state/studioStore';
import { seekPlayer } from '../player/controller';

const KIND_TONE: Record<string, string> = {
  hook: 'bg-pink-500/15 text-pink-300',
  content: 'bg-sky-500/15 text-sky-300',
  cta: 'bg-emerald-500/15 text-emerald-300',
  outro: 'bg-amber-500/15 text-amber-300',
};

export default function ScenePanel({ scenes }: { scenes: Scene[] }) {
  const selectedSceneIndex = useStudio((s) => s.selectedSceneIndex);
  const selectScene = useStudio((s) => s.selectScene);
  const updateScene = useStudio((s) => s.updateScene);

  let cursor = 0;
  const offsets = scenes.map((s) => {
    const start = cursor;
    cursor += s.duration;
    return start;
  });

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/8 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-100">Scenes</h2>
        <p className="text-[11px] text-gray-500">{scenes.length} scenes · tap to select</p>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {scenes.map((scene, i) => {
          const selected = i === selectedSceneIndex;
          const bg = scene.background as { from?: string; to?: string };
          return (
            <button
              key={scene.id}
              onClick={() => {
                selectScene(i);
                seekPlayer(offsets[i]! + 0.01);
              }}
              className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                selected ? 'border-pink-400/60 bg-pink-500/8' : 'border-white/8 bg-white/3 hover:border-white/20'
              }`}
            >
              <div
                className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md"
                style={{ background: `linear-gradient(135deg, ${bg.from ?? '#333'}, ${bg.to ?? '#222'})` }}
              >
                <span className="absolute left-0 top-0 h-full w-1" style={{ background: 'rgba(255,255,255,0.4)' }} />
                <span className="absolute bottom-0.5 left-0.5 text-[8px] font-bold text-white/80">{i + 1}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${KIND_TONE[scene.kind] ?? ''}`}>
                    {scene.kind}
                  </span>
                  <span className="truncate text-xs font-medium text-gray-200">{scene.title}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-gray-500">{scene.narration}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <span className="text-[11px] tabular-nums text-gray-500">{Math.round(scene.duration)}s</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    updateScene(i, { layers: scene.layers.map((l) => ({ ...l, visible: !l.visible })) });
                  }}
                  className="rounded-md p-1 text-gray-500 hover:bg-white/8 hover:text-white"
                  title="Toggle all layers"
                >
                  {scene.layers.some((l) => l.visible) ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                </button>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

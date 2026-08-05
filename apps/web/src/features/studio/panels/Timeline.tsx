import { Copy, Plus, Trash2 } from 'lucide-react';
import type { Scene } from '@shortcraft/shared';
import { totalDuration } from '@shortcraft/renderer';
import { useStudio } from '../../../state/studioStore';
import { seekPlayer } from '../player/controller';

const KIND_COLORS: Record<string, string> = {
  hook: '#ff3d9a',
  content: '#4f8bff',
  cta: '#2fd48f',
  outro: '#f2b63a',
};

export default function Timeline({ scenes }: { scenes: Scene[] }) {
  const currentTime = useStudio((s) => s.currentTime);
  const selectedSceneIndex = useStudio((s) => s.selectedSceneIndex);
  const selectScene = useStudio((s) => s.selectScene);
  const addScene = useStudio((s) => s.addScene);
  const removeScene = useStudio((s) => s.removeScene);
  const duplicateScene = useStudio((s) => s.duplicateScene);

  const duration = totalDuration(scenes);
  const playhead = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Global start of each scene.
  let cursor = 0;
  const offsets = scenes.map((s) => {
    const start = cursor;
    cursor += s.duration;
    return start;
  });

  return (
    <div className="border-t border-white/8 bg-[#0e0e16] px-3 pb-3 pt-2.5">
      <div className="relative mb-2 h-11 select-none">
        <div className="flex h-full w-full gap-0.5">
          {scenes.map((scene, i) => {
            const width = duration > 0 ? (scene.duration / duration) * 100 : 0;
            const selected = i === selectedSceneIndex;
            return (
              <button
                key={scene.id}
                onClick={() => {
                  selectScene(i);
                  seekPlayer(offsets[i]! + 0.01);
                }}
                className={`relative flex h-full items-center justify-center overflow-hidden rounded-md border transition-all ${
                  selected ? 'border-white/70' : 'border-white/8 hover:border-white/30'
                }`}
                style={{
                  width: `calc(${width}% - 2px)`,
                  background: `linear-gradient(135deg, ${
                    (scene.background as { from?: string }).from ?? '#333'
                  }, ${(scene.background as { to?: string }).to ?? '#222'})`,
                }}
                title={`${i + 1}. ${scene.title} (${Math.round(scene.duration)}s)`}
              >
                <span
                  className="absolute inset-y-0 left-0 w-1"
                  style={{ background: KIND_COLORS[scene.kind] ?? '#888' }}
                />
                <span className="truncate px-2 text-[10px] font-medium text-white/90 [text-shadow:0_1px_3px_rgba(0,0,0,0.6)]">
                  {Math.round(scene.duration)}s
                </span>
              </button>
            );
          })}
        </div>
        {/* Playhead */}
        <div className="pointer-events-none absolute inset-y-0" style={{ left: `calc(${playhead}% )` }}>
          <div className="h-full w-[2px] -translate-x-1/2 bg-white" />
          <div className="absolute -top-0.5 left-1/2 -translate-x-1/2">
            <div className="size-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-white" />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            onClick={() => addScene(selectedSceneIndex + 1)}
            className="flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-gray-400 transition-colors hover:border-white/25 hover:text-white"
          >
            <Plus className="size-3.5" /> Scene
          </button>
          <button
            onClick={() => duplicateScene(selectedSceneIndex)}
            className="flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-gray-400 transition-colors hover:border-white/25 hover:text-white"
          >
            <Copy className="size-3.5" /> Duplicate
          </button>
        </div>
        <button
          onClick={() => removeScene(selectedSceneIndex)}
          disabled={scenes.length <= 1}
          className="flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 text-xs text-gray-500 transition-colors hover:border-red-500/30 hover:text-red-300 disabled:opacity-30"
        >
          <Trash2 className="size-3.5" /> Delete
        </button>
      </div>
    </div>
  );
}

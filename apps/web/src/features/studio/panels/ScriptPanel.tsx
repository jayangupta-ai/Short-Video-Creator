import { useRef, useState } from 'react';
import { ChevronDown, Plus, Sparkles, Wand2 } from 'lucide-react';
import type { GeneratedScript, ScriptBeat } from '@shortcraft/shared';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { useStudio } from '../../../state/studioStore';
import { toast } from '../../../components/Toast';

const KIND_TONE: Record<string, 'pink' | 'blue' | 'green' | 'amber'> = {
  hook: 'pink',
  content: 'blue',
  cta: 'green',
  outro: 'amber',
};

const QUICK_REFINES = [
  { label: 'Improve hook', instruction: 'Make the hook more compelling and click-stopping' },
  { label: 'Make shorter', instruction: 'Make the script shorter and tighter' },
  { label: 'Make longer', instruction: 'Expand the script with more valuable detail' },
  { label: 'More energetic', instruction: 'Rewrite with more energy and punch' },
  { label: 'More professional', instruction: 'Rewrite in a calm, professional tone' },
];

function Editable({ value, onCommit, multiline, className }: { value: string; onCommit: (v: string) => void; multiline?: boolean; className?: string }) {
  const [draft, setDraft] = useState(value);
  const [editing, setEditing] = useState(false);
  const committed = useRef(value);

  if (committed.current !== value) {
    committed.current = value;
    if (!editing) setDraft(value);
  }

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className={`w-full cursor-text rounded-lg border border-transparent px-2 py-1 text-left transition-colors hover:border-white/10 hover:bg-white/4 ${className}`}
        title="Click to edit"
      >
        {multiline ? <span className="whitespace-pre-wrap leading-relaxed">{value}</span> : value}
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-pink-400/40 bg-white/4 p-1.5">
      {multiline ? (
        <textarea
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          className="w-full resize-none bg-transparent px-1 text-sm leading-relaxed text-gray-100 focus:outline-none"
        />
      ) : (
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="w-full bg-transparent px-1 text-sm text-gray-100 focus:outline-none"
        />
      )}
      <div className="mt-1 flex justify-end gap-1">
        <button
          onClick={() => {
            setEditing(false);
            setDraft(value);
          }}
          className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-white/8"
        >
          Cancel
        </button>
        <button
          onClick={() => {
            setEditing(false);
            onCommit(draft);
          }}
          className="rounded bg-pink-500 px-2.5 py-1 text-xs font-medium text-white hover:bg-pink-400"
        >
          Done
        </button>
      </div>
    </div>
  );
}

export default function ScriptPanel({ script }: { script: GeneratedScript }) {
  const updateScript = useStudio((s) => s.updateScript);
  const refine = useStudio((s) => s.refine);
  const busy = useStudio((s) => s.busy);
  const systemStatus = useStudio((s) => s.systemStatus);
  const [refineOpen, setRefineOpen] = useState(false);
  const [customInstruction, setCustomInstruction] = useState('');

  const online = systemStatus?.offline === false;

  const commitScript = (next: Partial<GeneratedScript>) => updateScript({ ...script, ...next });

  const handleRefine = async (instruction: string) => {
    setRefineOpen(false);
    await refine(instruction);
    toast(online ? 'Script refined by AI' : 'Script updated with built-in engine', 'success');
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-pink-400" />
          <h2 className="text-sm font-semibold text-gray-100">Script</h2>
          <Badge tone={online ? 'green' : 'amber'}>{online ? 'AI assisted' : 'Offline engine'}</Badge>
        </div>
        <div className="relative">
          <Button variant="secondary" size="sm" onClick={() => setRefineOpen((v) => !v)} loading={busy} icon={<Wand2 className="size-3.5" />}>
            Refine
          </Button>
          {refineOpen && (
            <div className="absolute right-0 top-10 z-30 w-64 overflow-hidden rounded-xl border border-white/10 bg-[#1c1c28] p-2 shadow-2xl">
              {QUICK_REFINES.map((q) => (
                <button
                  key={q.instruction}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-gray-200 hover:bg-white/8"
                  onClick={() => void handleRefine(q.instruction)}
                >
                  <Sparkles className="size-3.5 text-pink-400" />
                  {q.label}
                </button>
              ))}
              <div className="mt-1 border-t border-white/8 pt-2">
                <textarea
                  value={customInstruction}
                  onChange={(e) => setCustomInstruction(e.target.value)}
                  placeholder="Custom instruction…"
                  rows={2}
                  className="w-full resize-none rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-xs text-gray-200 placeholder:text-gray-600 focus:border-pink-400/50 focus:outline-none"
                />
                <button
                  disabled={customInstruction.trim().length < 3}
                  className="mt-1.5 w-full rounded-lg bg-pink-500 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-pink-400 disabled:opacity-40"
                  onClick={() => void handleRefine(customInstruction.trim())}
                >
                  Apply instruction
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <div className="space-y-1">
          <label className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Title</label>
          <Editable value={script.title} onCommit={(v) => commitScript({ title: v })} className="text-base font-semibold text-white" />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Idea</label>
          <Editable value={script.idea} onCommit={(v) => commitScript({ idea: v })} multiline className="text-sm text-gray-300" />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
            Hook <span className="normal-case text-gray-600">— first 3 seconds decide everything</span>
          </label>
          <Editable value={script.hook} onCommit={(v) => commitScript({ hook: v })} multiline className="border-l-2 border-pink-500/60 bg-pink-500/5 text-sm font-medium text-pink-100" />
        </div>

        <div className="space-y-2">
          <label className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Scenes</label>
          {script.beats.map((beat, i) => (
            <BeatCard key={beat.id} beat={beat} index={i} onCommit={(patch) => {
              const beats = script.beats.map((b, j) => (j === i ? { ...b, ...patch } : b));
              commitScript({ beats });
            }} />
          ))}
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Call to action</label>
          <Editable value={script.cta} onCommit={(v) => commitScript({ cta: v })} multiline className="border-l-2 border-emerald-500/50 bg-emerald-500/5 text-sm font-medium text-emerald-100" />
        </div>

        <div className="space-y-2">
          <label className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Hashtags</label>
          <div className="flex flex-wrap gap-1.5">
            {script.suggestedHashtags.map((tag) => (
              <span key={tag} className="rounded-full border border-pink-400/30 bg-pink-500/10 px-2.5 py-1 text-xs font-medium text-pink-200">
                #{tag}
              </span>
            ))}
          </div>
          <button
            onClick={() => {
              const newTag = `tag${script.suggestedHashtags.length + 1}`;
              commitScript({ suggestedHashtags: [...script.suggestedHashtags, newTag] });
            }}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300"
          >
            <Plus className="size-3" /> Add tag
          </button>
        </div>
      </div>
    </div>
  );
}

function BeatCard({ beat, index, onCommit }: { beat: ScriptBeat; index: number; onCommit: (patch: Partial<ScriptBeat>) => void }) {
  return (
    <div className="rounded-xl border border-white/8 bg-white/3 p-3 transition-colors hover:border-white/15">
      <div className="mb-1.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex size-5 items-center justify-center rounded-md bg-white/8 text-[11px] font-bold text-gray-300">{index + 1}</span>
          <Badge tone={KIND_TONE[beat.kind] ?? 'gray'}>{beat.kind}</Badge>
          <Editable value={beat.sceneTitle} onCommit={(v) => onCommit({ sceneTitle: v })} className="text-xs font-medium text-gray-200" />
        </div>
        <span className="text-[11px] tabular-nums text-gray-600">{Math.round(beat.duration)}s</span>
      </div>
      <Editable value={beat.narration} onCommit={(v) => onCommit({ narration: v })} multiline className="text-sm text-gray-300" />
      <div className="mt-2 flex items-center gap-1.5">
        <ChevronDown className="size-3 rotate-180 text-gray-600" />
        <Editable
          value={beat.visualHint}
          onCommit={(v) => onCommit({ visualHint: v })}
          className="text-xs text-gray-500"
        />
      </div>
    </div>
  );
}

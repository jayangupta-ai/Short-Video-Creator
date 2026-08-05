import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clapperboard, RefreshCw, Video } from 'lucide-react';
import { useStudio } from '../../state/studioStore';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { totalDuration } from '@shortcraft/renderer';
import ScriptPanel from './panels/ScriptPanel';
import ScenePanel from './panels/ScenePanel';
import InspectorPanel from './panels/InspectorPanel';
import PreviewPlayer from './panels/PreviewPlayer';
import Timeline from './panels/Timeline';
import ExportDialog from './panels/ExportDialog';
import RegenerateDialog from './panels/RegenerateDialog';

type Tab = 'script' | 'scenes';

function InspectorHost() {
  const selectedSceneIndex = useStudio((s) => s.selectedSceneIndex);
  const project = useStudio((s) => s.current);
  if (!project) return null;
  const index = Math.min(project.scenes.length - 1, Math.max(0, selectedSceneIndex));
  return <InspectorPanel scene={project.scenes[index]!} sceneIndex={index} />;
}

export default function StudioPage() {
  const { id } = useParams<{ id: string }>();
  const current = useStudio((s) => s.current);
  const loading = useStudio((s) => s.loading);
  const error = useStudio((s) => s.error);
  const busy = useStudio((s) => s.busy);
  const systemStatus = useStudio((s) => s.systemStatus);
  const loadProject = useStudio((s) => s.loadProject);
  const patchProject = useStudio((s) => s.patchProject);

  const [tab, setTab] = useState<Tab>('script');
  const [exportOpen, setExportOpen] = useState(false);
  const [regenerateOpen, setRegenerateOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');

  useEffect(() => {
    if (id) void loadProject(id);
  }, [id, loadProject]);

  const online = systemStatus?.offline === false;
  const project = current;

  if (loading && !project) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex items-center gap-3 text-gray-400">
          <span className="animate-sc-spin size-4 rounded-full border-2 border-pink-500 border-t-transparent" />
          Loading project…
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4">
        <p className="text-gray-400">{error ?? 'Project not found.'}</p>
        <Link to="/">
          <Button icon={<ArrowLeft className="size-4" />}>Back to dashboard</Button>
        </Link>
      </div>
    );
  }

  const duration = totalDuration(project.scenes);

  return (
    <div className="flex h-screen flex-col bg-[#0a0a10]">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/8 bg-[#0c0c14] px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/" className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-pink-500 to-purple-600" aria-label="Dashboard">
            <Clapperboard className="size-4 text-white" />
          </Link>
          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => {
                setEditingTitle(false);
                if (titleDraft.trim() && titleDraft.trim() !== project.title) {
                  patchProject({ title: titleDraft.trim() });
                }
              }}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              className="w-72 rounded-lg border border-white/10 bg-white/6 px-3 py-1.5 text-sm text-gray-100 focus:outline-none"
            />
          ) : (
            <button
              onClick={() => {
                setTitleDraft(project.title);
                setEditingTitle(true);
              }}
              className="max-w-md truncate rounded-lg px-2 py-1 text-sm font-semibold text-gray-100 transition-colors hover:bg-white/6"
              title="Rename project"
            >
              {project.title}
            </button>
          )}
          <Badge tone={online ? 'green' : 'amber'}>
            <span className={`size-1.5 rounded-full ${online ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            {online ? 'AI' : 'Offline engine'}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {busy && <Badge tone="blue">Saving…</Badge>}
          <Button variant="secondary" size="sm" onClick={() => setRegenerateOpen(true)} icon={<RefreshCw className="size-3.5" />}>
            Regenerate
          </Button>
          <Button size="sm" onClick={() => setExportOpen(true)} icon={<Video className="size-3.5" />}>
            Export
          </Button>
        </div>
      </header>

      {/* Body */}
      <div className="flex min-h-0 flex-1">
        {/* Left sidebar */}
        <aside className="flex w-[19rem] shrink-0 flex-col border-r border-white/8 bg-[#0c0c14]">
          <div className="flex shrink-0 border-b border-white/8 p-2">
            {(['script', 'scenes'] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
                  tab === t ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1">
            {tab === 'script' ? <ScriptPanel script={project.script} /> : <ScenePanel scenes={project.scenes} />}
          </div>
        </aside>

        {/* Center preview */}
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-hidden">
            <PreviewPlayer project={project} />
          </div>
          <Timeline scenes={project.scenes} />
        </main>

        {/* Right inspector */}
        <aside className="w-[20rem] shrink-0 border-l border-white/8 bg-[#0c0c14]">
          <InspectorHost />
        </aside>
      </div>

      <ExportDialog project={project} open={exportOpen} onClose={() => setExportOpen(false)} />
      <RegenerateDialog open={regenerateOpen} onClose={() => setRegenerateOpen(false)} />
    </div>
  );
}

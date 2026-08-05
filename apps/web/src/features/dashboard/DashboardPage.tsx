import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clapperboard, Plus, Settings } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStudio } from '../../state/studioStore';
import NewProjectDialog from './NewProjectDialog';
import ProjectCard from './ProjectCard';

export default function DashboardPage() {
  const projects = useStudio((s) => s.projects);
  const loading = useStudio((s) => s.loading);
  const error = useStudio((s) => s.error);
  const systemStatus = useStudio((s) => s.systemStatus);
  const listProjects = useStudio((s) => s.listProjects);

  const [newOpen, setNewOpen] = useState(false);

  useEffect(() => {
    void listProjects();
  }, [listProjects]);

  const online = systemStatus?.offline === false;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#0a0a10]/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-pink-500 to-purple-600">
              <Clapperboard className="size-4.5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">ShortCraft</h1>
              <p className="text-[11px] text-gray-500">Idea → editable short</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={online ? 'green' : 'amber'}>
              <span className={`size-1.5 rounded-full ${online ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {systemStatus ? (online ? systemStatus.providerLabel : 'Offline engine') : '…'}
            </Badge>
            <Button variant="ghost" size="sm" onClick={() => (window.location.href = '/settings')}>
              <Settings className="size-4" />
            </Button>
            <Button size="sm" onClick={() => setNewOpen(true)} icon={<Plus className="size-4" />}>
              New short
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8 flex flex-col gap-1">
          <h2 className="text-2xl font-bold tracking-tight text-white">Your shorts</h2>
          <p className="text-sm text-gray-500">
            Generate, edit, and export professional vertical videos from a single idea.
          </p>
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-500/25 bg-red-500/8 p-6 text-sm text-red-200">
            <p className="font-semibold">Could not reach the ShortCraft server.</p>
            <p className="mt-1 text-red-300/80">
              Start it with <code className="rounded bg-black/30 px-1.5 py-0.5">npm run dev</code> in the project root.
            </p>
            <button onClick={() => void listProjects()} className="mt-3 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/16">
              Retry
            </button>
          </div>
        ) : null}

        {!error && loading && projects.length === 0 ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-white/8 bg-[#13131c]">
                <div className="sc-shimmer aspect-[9/12] w-full" />
                <div className="space-y-2 p-4">
                  <div className="sc-shimmer h-3.5 w-3/4 rounded" />
                  <div className="sc-shimmer h-3 w-full rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {!error && !loading && projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/12 bg-white/2 py-24 text-center">
            <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500/20 to-purple-600/20">
              <Clapperboard className="size-8 text-pink-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Turn an idea into a video in seconds</h3>
            <p className="mt-1 max-w-md text-sm text-gray-500">
              Type a topic like “5 myths about sleep” and ShortCraft writes the script, builds the storyboard,
              and opens it in a full editing studio.
            </p>
            <Button className="mt-6" onClick={() => setNewOpen(true)} icon={<Plus className="size-4" />}>
              Create your first short
            </Button>
            <Link to="/settings" className="mt-4 text-xs text-gray-600 underline-offset-2 hover:text-gray-400 hover:underline">
              Connect an AI provider for richer generations
            </Link>
          </div>
        ) : null}

        {projects.length > 0 ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
            <button
              onClick={() => setNewOpen(true)}
              className="flex aspect-[9/12] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/12 text-gray-500 transition-colors hover:border-pink-400/40 hover:text-gray-300"
            >
              <Plus className="size-8" />
              <span className="text-sm font-medium">New short</span>
            </button>
          </div>
        ) : null}
      </main>

      <NewProjectDialog open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}

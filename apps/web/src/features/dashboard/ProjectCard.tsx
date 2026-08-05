import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreVertical, Pencil, Trash2 } from 'lucide-react';
import type { Project } from '@shortcraft/shared';
import { useStudio } from '../../state/studioStore';
import { toast } from '../../components/Toast';

function formatDuration(seconds: number): string {
  if (!seconds || seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const KIND_LABELS: Record<string, string> = {
  hook: 'Hook',
  content: 'Value',
  cta: 'CTA',
  outro: 'Outro',
};

export default function ProjectCard({ project }: { project: Project }) {
  const navigate = useNavigate();
  const deleteProject = useStudio((s) => s.deleteProject);
  const [menuOpen, setMenuOpen] = useState(false);

  const gradient = `linear-gradient(${project.styleId ? '' : ''}135deg, ${
    (project.scenes[0]?.background as { from?: string })?.from ?? '#0b1026'
  }, ${(project.scenes[0]?.background as { to?: string })?.to ?? '#1b0b3b'})`;

  const totalDuration = project.scenes.reduce((a, s) => a + s.duration, 0);
  const kinds = [...new Set(project.scenes.map((s) => s.kind))].map((k) => KIND_LABELS[k] ?? k).join(' · ');

  return (
    <div
      className="group relative cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-[#13131c] transition-all duration-200 hover:-translate-y-0.5 hover:border-white/20 hover:shadow-[0_8px_40px_rgba(0,0,0,0.45)]"
      onClick={() => navigate(`/studio/${project.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/studio/${project.id}`)}
    >
      <div className="relative aspect-[9/12] w-full" style={{ background: gradient }}>
        <div className="absolute inset-0 flex items-end p-4">
          <div className="w-full">
            <div className="rounded-lg bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
              ▶ {formatDuration(totalDuration)} · {project.scenes.length} scenes
            </div>
          </div>
        </div>
        <div className="absolute right-3 top-3">
          <button
            className="rounded-lg bg-black/30 p-1.5 text-white/80 opacity-0 backdrop-blur transition-opacity hover:bg-black/50 group-hover:opacity-100"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
            }}
            aria-label="Project menu"
          >
            <MoreVertical className="size-4" />
          </button>
          {menuOpen && (
            <div
              className="absolute right-0 top-9 z-10 w-40 overflow-hidden rounded-xl border border-white/10 bg-[#1c1c28] py-1 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-200 hover:bg-white/8"
                onClick={() => navigate(`/studio/${project.id}`)}
              >
                <Pencil className="size-3.5 text-gray-400" /> Open studio
              </button>
              <button
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-300 hover:bg-red-500/10"
                onClick={async () => {
                  setMenuOpen(false);
                  await deleteProject(project.id);
                  toast('Project deleted', 'info');
                }}
              >
                <Trash2 className="size-3.5" /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-1.5 p-4">
        <h3 className="truncate text-sm font-semibold text-gray-100">{project.title}</h3>
        <p className="line-clamp-2 text-xs text-gray-500">{project.idea}</p>
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-gray-600">{kinds}</span>
          <span className="text-[11px] text-gray-600">{timeAgo(project.updatedAt)}</span>
        </div>
      </div>
    </div>
  );
}

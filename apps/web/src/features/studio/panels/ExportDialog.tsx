import { useMemo, useState } from 'react';
import { Download, Film, Loader2 } from 'lucide-react';
import type { Project, VideoConfig } from '@shortcraft/shared';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Field } from '../../../components/ui/Field';
import { exportVideo, isMp4, pickMimeType } from '../export/exporter';
import { useStudio } from '../../../state/studioStore';
import { toast } from '../../../components/Toast';

type Quality = 'high' | 'normal' | 'draft';

const QUALITY: Record<Quality, { label: string; videoBitrate: number; audioBitrate: number }> = {
  high: { label: 'High', videoBitrate: 14_000_000, audioBitrate: 192_000 },
  normal: { label: 'Normal', videoBitrate: 9_000_000, audioBitrate: 160_000 },
  draft: { label: 'Draft', videoBitrate: 4_500_000, audioBitrate: 128_000 },
};

const RESOLUTIONS: Record<string, { width: number; height: number }> = {
  '9:16': { width: 1080, height: 1920 },
  '1:1': { width: 1080, height: 1080 },
  '16:9': { width: 1920, height: 1080 },
};

export default function ExportDialog({ project, open, onClose }: { project: Project; open: boolean; onClose: () => void }) {
  const [quality, setQuality] = useState<Quality>('high');
  const [resKey, setResKey] = useState<'720' | '1080'>('1080');
  const [fps, setFps] = useState(project.videoConfig.fps ?? 30);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('');
  const [result, setResult] = useState<{ url: string; mimeType: string; duration: number } | null>(null);

  const mimeType = useMemo(() => pickMimeType(), []);
  const formatName = isMp4(mimeType) ? 'MP4' : 'WebM';

  const aspect = project.videoConfig.aspect;
  const baseRes = RESOLUTIONS[aspect] ?? RESOLUTIONS['9:16']!;
  const scale = resKey === '720' ? 0.6667 : 1;

  const config: VideoConfig = {
    ...project.videoConfig,
    width: Math.round(baseRes.width * scale),
    height: Math.round(baseRes.height * scale),
    fps,
  };

  const handleExport = async () => {
    setExporting(true);
    setProgress(0);
    setResult(null);
    try {
      const { url, mimeType: type } = await exportVideo(
        project,
        { config, ...QUALITY[quality], mimeType },
        (p, label) => {
          setProgress(p);
          setStatusLabel(label);
        },
      );
      const duration = project.scenes.reduce((a, s) => a + s.duration, 0);
      setResult({ url, mimeType: type, duration });
      useStudio.getState().patchProject({ status: 'exported' });
      toast('Export complete', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Export failed', 'error');
    } finally {
      setExporting(false);
      setStatusLabel('');
    }
  };

  const downloadName = `${project.title.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() || 'short'}.${isMp4(mimeType) ? 'mp4' : 'webm'}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Export video"
      width="max-w-xl"
      footer={
        result ? (
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <a href={result.url} download={downloadName}>
              <Button icon={<Download className="size-4" />}>Download {formatName}</Button>
            </a>
          </div>
        ) : (
          <div className="flex justify-end">
            <Button onClick={() => void handleExport()} disabled={exporting} loading={exporting} icon={<Film className="size-4" />}>
              {exporting ? 'Exporting…' : `Export ${formatName}`}
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-5">
        {exporting ? (
          <div className="space-y-4 py-6">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-300">{statusLabel || 'Preparing…'}</span>
              <span className="font-semibold tabular-nums text-pink-300">{Math.round(progress * 100)}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/8">
              <div
                className="h-full rounded-full bg-gradient-to-r from-pink-500 to-purple-500 transition-[width] duration-200"
                style={{ width: `${Math.max(2, progress * 100)}%` }}
              />
            </div>
            <p className="flex items-center gap-2 text-xs text-gray-500">
              <Loader2 className="size-3.5 animate-sc-spin" />
              Your tab must stay open. This runs at real-time speed in your browser.
            </p>
          </div>
        ) : result ? (
          <div className="space-y-3">
            <div className="flex items-center gap-4 rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-3">
              <video src={result.url} controls className="h-40 rounded-lg bg-black" />
              <div className="text-sm">
                <p className="font-semibold text-emerald-300">Export ready</p>
                <p className="mt-1 text-xs text-gray-400">
                  {result.duration.toFixed(1)}s · {config.width}×{config.height}@{fps}fps · {formatName}
                </p>
                <a
                  href={result.url}
                  download={downloadName}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/16"
                >
                  <Download className="size-3.5" /> Save file
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Field label="Quality">
              <div className="grid grid-cols-3 gap-2">
                {(['high', 'normal', 'draft'] as Quality[]).map((q) => (
                  <button
                    key={q}
                    onClick={() => setQuality(q)}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                      quality === q ? 'border-pink-400/60 bg-pink-500/15 text-pink-200' : 'border-white/10 bg-white/4 text-gray-400 hover:border-white/25'
                    }`}
                  >
                    {QUALITY[q].label}
                  </button>
                ))}
              </div>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Resolution" hint={aspect}>
                <div className="grid grid-cols-2 gap-2">
                  {(['1080', '720'] as const).map((r) => (
                    <button
                      key={r}
                      onClick={() => setResKey(r)}
                      className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                        resKey === r ? 'border-pink-400/60 bg-pink-500/15 text-pink-200' : 'border-white/10 bg-white/4 text-gray-400 hover:border-white/25'
                      }`}
                    >
                      {r === '1080' ? 'Full HD' : 'HD 720'}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Frame rate">
                <div className="grid grid-cols-2 gap-2">
                  {([30, 60] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFps(f)}
                      className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                        fps === f ? 'border-pink-400/60 bg-pink-500/15 text-pink-200' : 'border-white/10 bg-white/4 text-gray-400 hover:border-white/25'
                      }`}
                    >
                      {f} fps
                    </button>
                  ))}
                </div>
              </Field>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/3 p-3 text-xs leading-relaxed text-gray-500">
              <p className="font-medium text-gray-400">Export summary</p>
              <p className="mt-1">
                {project.scenes.reduce((a, s) => a + s.duration, 0).toFixed(1)}s · {config.width}×{config.height}@{fps}fps ·{' '}
                {Math.round(QUALITY[quality].videoBitrate / 1_000_000)} Mbps · {formatName}
              </p>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

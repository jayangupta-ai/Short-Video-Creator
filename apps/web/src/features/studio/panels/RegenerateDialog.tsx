import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PLATFORMS, PLATFORM_LABELS, TEMPLATES, TONES, TONE_LABELS, type Platform, type Tone } from '@shortcraft/shared';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Field, TextArea, Select } from '../../../components/ui/Field';
import { useStudio } from '../../../state/studioStore';

export default function RegenerateDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const current = useStudio((s) => s.current);
  const regenerate = useStudio((s) => s.regenerate);
  const busy = useStudio((s) => s.busy);

  const [idea, setIdea] = useState(current?.idea ?? '');
  const [platform, setPlatform] = useState<Platform>((current?.script.platform as Platform) ?? 'tiktok');
  const [tone, setTone] = useState<Tone>((current?.script.tone as Tone) ?? 'energetic');
  const [targetLength, setTargetLength] = useState(current?.script.targetLength ?? 30);
  const [templateId, setTemplateId] = useState(current?.script.beats.length ? '' : '');

  const submit = async () => {
    if (!current) return;
    await regenerate({ idea: idea.trim(), platform, tone, targetLength, templateId: templateId || undefined });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Regenerate with new settings"
      width="max-w-lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} disabled={idea.trim().length < 3} loading={busy} icon={<RefreshCw className="size-4" />}>
            Regenerate
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Idea">
          <TextArea value={idea} onChange={(e) => setIdea(e.target.value)} rows={2} maxLength={400} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Platform">
            <Select value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {PLATFORM_LABELS[p]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tone">
            <Select value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {TONE_LABELS[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Target length">
            <div className="grid grid-cols-5 gap-1.5">
              {[15, 30, 45, 60, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => setTargetLength(d)}
                  className={`rounded-lg border px-1 py-2 text-xs font-medium ${
                    targetLength === d ? 'border-pink-400/60 bg-pink-500/15 text-pink-200' : 'border-white/10 bg-white/4 text-gray-400'
                  }`}
                >
                  {d}s
                </button>
              ))}
            </div>
          </Field>
          <Field label="Template">
            <Select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
              <option value="">Auto</option>
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </div>
    </Modal>
  );
}

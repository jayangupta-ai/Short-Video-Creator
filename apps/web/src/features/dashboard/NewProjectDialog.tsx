import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Wand2 } from 'lucide-react';
import { DURATION_OPTIONS, PLATFORMS, PLATFORM_LABELS, TEMPLATES, TONES, TONE_LABELS, getStylePreset, type Platform, type Tone } from '@shortcraft/shared';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Field, TextArea, TextField, Select } from '../../components/ui/Field';
import { useStudio } from '../../state/studioStore';
import { toast } from '../../components/Toast';

export default function NewProjectDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const createProject = useStudio((s) => s.createProject);
  const busy = useStudio((s) => s.busy);

  const [idea, setIdea] = useState('');
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<Platform>('tiktok');
  const [tone, setTone] = useState<Tone>('energetic');
  const [targetLength, setTargetLength] = useState(30);
  const [templateId, setTemplateId] = useState<string>('');
  const [styleId, setStyleId] = useState('midnight-neon');
  const [creating, setCreating] = useState(false);

  const styles = useStudio((s) => s.styles);
  const selectedStyle = getStylePreset(styleId);

  const sampleIdeas = useMemo(
    () => [
      '5 myths about sleep most people still believe',
      'How to build a morning routine that actually sticks',
      'Why cold showers changed my productivity',
      '3 money habits I wish I learned at 20',
      'The science of why we procrastinate',
      'How AI tools will change content creation',
    ],
    [],
  );

  const canSubmit = idea.trim().length >= 3;

  const handleSubmit = async () => {
    if (!canSubmit || creating) return;
    setCreating(true);
    try {
      const project = await createProject({
        title: title.trim() || undefined,
        idea: idea.trim(),
        platform,
        tone,
        targetLength,
        templateId: templateId || undefined,
        styleId,
      });
      onClose();
      navigate(`/studio/${project.id}`);
    } catch {
      toast('Could not create the project. Is the server running?', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create a new short"
      width="max-w-2xl"
      footer={
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-500">Takes ~2 seconds. You can edit everything afterwards.</p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={() => void handleSubmit()} disabled={!canSubmit} loading={creating} icon={<Wand2 className="size-4" />}>
              {creating ? 'Crafting your short…' : 'Generate short'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <Field label="What's the idea?" hint={`${idea.length}/400`}>
            <TextArea
              autoFocus
              value={idea}
              maxLength={400}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Describe a topic, a script idea, or paste a raw script…"
              rows={3}
            />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {sampleIdeas.map((s) => (
              <button
                key={s}
                onClick={() => setIdea(s)}
                className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-[11px] text-gray-400 transition-colors hover:border-pink-400/40 hover:text-gray-200"
              >
                {s.length > 34 ? `${s.slice(0, 34)}…` : s}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Title (optional)">
            <TextField
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Auto-generated if empty"
              maxLength={120}
            />
          </Field>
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
              {DURATION_OPTIONS.map((d) => (
                <button
                  key={d}
                  onClick={() => setTargetLength(d)}
                  className={`rounded-lg border px-1 py-2 text-xs font-medium transition-colors ${
                    targetLength === d
                      ? 'border-pink-400/60 bg-pink-500/15 text-pink-200'
                      : 'border-white/10 bg-white/4 text-gray-400 hover:border-white/25'
                  }`}
                >
                  {d}s
                </button>
              ))}
            </div>
          </Field>
        </div>

        <Field label="Structure template">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => setTemplateId(t.id)}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  templateId === t.id
                    ? 'border-pink-400/60 bg-pink-500/10'
                    : 'border-white/10 bg-white/4 hover:border-white/25'
                }`}
              >
                <span className="block text-xs font-semibold text-gray-100">{t.name}</span>
                <span className="mt-1 block text-[11px] leading-snug text-gray-500">{t.description}</span>
              </button>
            ))}
          </div>
        </Field>

        <div className="space-y-2">
          <span className="text-xs font-medium text-gray-400">Visual style</span>
          <div className="flex flex-wrap gap-2">
            {(styles.length > 0 ? styles : []).map((style) => (
              <button
                key={style.id}
                onClick={() => setStyleId(style.id)}
                title={style.description}
                className={`flex items-center gap-2 rounded-xl border p-1.5 pr-3 transition-all ${
                  styleId === style.id
                    ? 'border-pink-400/60 bg-white/6'
                    : 'border-white/10 bg-white/3 hover:border-white/25'
                }`}
              >
                <span
                  className="size-7 rounded-lg"
                  style={{ background: `linear-gradient(135deg, ${style.backgroundFrom}, ${style.backgroundTo})` }}
                />
                <span className="text-xs font-medium text-gray-200">{style.name}</span>
                <span
                  className="size-3 rounded-full"
                  style={{ background: style.accent }}
                  aria-hidden
                />
              </button>
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-gray-500">
            <Sparkles className="size-3 text-pink-400" />
            {selectedStyle.description}
          </p>
        </div>
      </div>
    </Modal>
  );
}

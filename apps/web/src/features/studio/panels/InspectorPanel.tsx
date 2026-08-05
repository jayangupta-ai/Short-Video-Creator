import { useRef, useState, type ReactNode } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Scene } from '@shortcraft/shared';
import {
  ANIMATION_TYPES,
  ANCHOR_POSITIONS,
  LAYER_TYPES,
  STYLE_PRESETS,
  TRANSITION_TYPES,
} from './inspectorMeta';
import { useStudio } from '../../../state/studioStore';
import { toast } from '../../../components/Toast';

export default function InspectorPanel({ scene, sceneIndex }: { scene: Scene; sceneIndex: number }) {
  const selectedLayerId = useStudio((s) => s.selectedLayerId);
  const selectLayer = useStudio((s) => s.selectLayer);
  const updateScene = useStudio((s) => s.updateScene);
  const updateLayer = useStudio((s) => s.updateLayer);
  const addLayer = (type: string) => {
    const layer = createLayerOfType(scene, type);
    updateScene(sceneIndex, { layers: [...scene.layers, layer] });
    selectLayer(layer.id);
  };
  const removeLayer = (layerId: string) => {
    updateScene(sceneIndex, { layers: scene.layers.filter((l) => l.id !== layerId) });
    if (selectedLayerId === layerId) selectLayer(null);
  };

  const selected = scene.layers.find((l) => l.id === selectedLayerId);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/8 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-100">Inspector</h2>
        <p className="text-[11px] text-gray-500">Scene {sceneIndex + 1} · {scene.title}</p>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        <Section title="Style preset">
          <div className="grid grid-cols-4 gap-2">
            {STYLE_PRESETS.map((style) => (
              <button
                key={style.id}
                title={style.name}
                onClick={() => useStudio.getState().setStyleId(style.id)}
                className={`aspect-video rounded-lg border transition-all ${
                  false ? '' : 'border-white/10 hover:border-white/30'
                }`}
                style={{ background: `linear-gradient(135deg, ${style.backgroundFrom}, ${style.backgroundTo})` }}
              />
            ))}
          </div>
        </Section>

        <Section title="Scene background">
          <BackgroundEditor scene={scene} sceneIndex={sceneIndex} updateScene={updateScene} />
        </Section>

        <Section title="Timing">
          <Row label="Duration">
            <input
              type="range"
              min={2}
              max={15}
              step={0.1}
              value={scene.duration}
              onChange={(e) => updateScene(sceneIndex, { duration: Number(e.target.value) })}
              className="flex-1"
            />
            <span className="w-10 text-right text-xs tabular-nums text-gray-400">{scene.duration.toFixed(1)}s</span>
          </Row>
          <Row label="Transition">
            <select
              value={scene.transition.type}
              onChange={(e) => updateScene(sceneIndex, { transition: { ...scene.transition, type: e.target.value as Scene['transition']['type'] } })}
              className="flex-1 rounded-lg border border-white/10 bg-white/6 px-2 py-1.5 text-xs text-gray-200 focus:outline-none"
            >
              {TRANSITION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Row>
        </Section>

        <Section
          title="Layers"
          action={
            <AddLayerMenu onAdd={addLayer} />
          }
        >
          <div className="space-y-1.5">
            {scene.layers.map((layer) => (
              <div
                key={layer.id}
                className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                  layer.id === selectedLayerId ? 'border-pink-400/60 bg-pink-500/8 text-gray-100' : 'border-white/8 bg-white/3 text-gray-300 hover:border-white/20'
                }`}
                onClick={() => selectLayer(layer.id === selectedLayerId ? null : layer.id)}
              >
                <span className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-wide text-gray-500">{layer.type}</span>
                  <span className="font-medium">{layer.name}</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      updateLayer(sceneIndex, layer.id, { visible: !layer.visible });
                    }}
                    className="rounded p-1 text-gray-500 hover:text-white"
                    title="Toggle visibility"
                  >
                    <span className={`size-2 rounded-full ${layer.visible ? 'bg-emerald-400' : 'bg-gray-600'}`} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeLayer(layer.id);
                    }}
                    className="rounded p-1 text-gray-600 hover:text-red-300"
                    title="Delete layer"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {selected ? (
          <Section title={`Layer · ${selected.type}`}>
            <LayerEditor
              scene={scene}
              sceneIndex={sceneIndex}
              layerId={selected.id}
              updateLayer={updateLayer}
            />
          </Section>
        ) : (
          <p className="text-center text-xs text-gray-600">Select a layer to edit its properties.</p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="w-20 shrink-0 text-xs text-gray-500">{label}</span>
      <div className="flex flex-1 items-center gap-2">{children}</div>
    </div>
  );
}

function ColorInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="color"
      value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#ffffff'}
      onChange={(e) => onChange(e.target.value)}
      className="shrink-0"
    />
  );
}

function NumberInput({ value, onChange, min = 0, max = 100, step = 1 }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <input
      type="number"
      value={Number(value.toFixed(2))}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-16 rounded-lg border border-white/10 bg-white/6 px-2 py-1 text-right text-xs text-gray-200 focus:outline-none"
    />
  );
}

function SelectInput({ value, options, onChange, labels }: { value: string; options: string[]; onChange: (v: string) => void; labels?: Record<string, string> }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="flex-1 rounded-lg border border-white/10 bg-white/6 px-2 py-1.5 text-xs text-gray-200 focus:outline-none"
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {labels?.[o] ?? o}
        </option>
      ))}
    </select>
  );
}

function SliderRow({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  display,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  display?: string;
}) {
  return (
    <Row label={label}>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="flex-1" />
      <span className="w-12 text-right text-xs tabular-nums text-gray-400">{display ?? value.toFixed(2)}</span>
    </Row>
  );
}

function AddLayerMenu({ onAdd }: { onAdd: (type: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 rounded-lg bg-pink-500/15 px-2 py-1 text-[11px] font-medium text-pink-300 hover:bg-pink-500/25"
      >
        <Plus className="size-3" /> Add
      </button>
      {open && (
        <div className="absolute right-0 top-7 z-20 w-32 overflow-hidden rounded-lg border border-white/10 bg-[#1c1c28] py-1 shadow-2xl">
          {LAYER_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => {
                setOpen(false);
                onAdd(t);
              }}
              className="block w-full px-3 py-1.5 text-left text-xs text-gray-200 hover:bg-white/8"
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function BackgroundEditor({ scene, sceneIndex, updateScene }: { scene: Scene; sceneIndex: number; updateScene: (i: number, p: Partial<Scene>) => void }) {
  const bg = scene.background;
  return (
    <div className="space-y-2.5">
      <Row label="Type">
        <SelectInput
          value={bg.type}
          options={['gradient', 'solid', 'media']}
          onChange={(v) => {
            if (v === 'gradient') updateScene(sceneIndex, { background: { type: 'gradient', from: '#0b1026', to: '#1b0b3b', angle: 135, animated: true } });
            else if (v === 'solid') updateScene(sceneIndex, { background: { type: 'solid', color: '#101018' } });
            else updateScene(sceneIndex, { background: { type: 'media', src: '', fit: 'cover', dim: 0.4 } });
          }}
          labels={{ gradient: 'Gradient', solid: 'Solid', media: 'Image / video' }}
        />
      </Row>

      {bg.type === 'gradient' && (
        <>
          <Row label="Colors">
            <ColorInput value={bg.from} onChange={(v) => updateScene(sceneIndex, { background: { ...bg, from: v } })} />
            <span className="text-gray-600">→</span>
            <ColorInput value={bg.to} onChange={(v) => updateScene(sceneIndex, { background: { ...bg, to: v } })} />
          </Row>
          <Row label="Angle">
            <input
              type="range"
              min={0}
              max={360}
              value={bg.angle}
              onChange={(e) => updateScene(sceneIndex, { background: { ...bg, angle: Number(e.target.value) } })}
              className="flex-1"
            />
            <span className="w-10 text-right text-xs tabular-nums text-gray-400">{bg.angle}°</span>
          </Row>
          <Row label="Animate">
            <button
              onClick={() => updateScene(sceneIndex, { background: { ...bg, animated: !bg.animated } })}
              className={`rounded-md px-2 py-1 text-[11px] font-medium ${bg.animated ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/8 text-gray-400'}`}
            >
              {bg.animated ? 'On' : 'Off'}
            </button>
          </Row>
        </>
      )}

      {bg.type === 'solid' && (
        <Row label="Color">
          <ColorInput value={bg.color} onChange={(v) => updateScene(sceneIndex, { background: { ...bg, color: v } })} />
          <input
            type="text"
            value={bg.color}
            onChange={(e) => updateScene(sceneIndex, { background: { ...bg, color: e.target.value } })}
            className="flex-1 rounded-lg border border-white/10 bg-white/6 px-2 py-1 text-xs text-gray-200 focus:outline-none"
          />
        </Row>
      )}

      {bg.type === 'media' && (
        <>
          <MediaPicker
            value={bg.src}
            onChange={(src) => updateScene(sceneIndex, { background: { ...bg, src } })}
          />
          <SliderRow label="Dim" value={bg.dim} onChange={(v) => updateScene(sceneIndex, { background: { ...bg, dim: v } })} />
        </>
      )}
    </div>
  );
}

function LayerEditor({
  scene,
  sceneIndex,
  layerId,
  updateLayer,
}: {
  scene: Scene;
  sceneIndex: number;
  layerId: string;
  updateLayer: (si: number, lid: string, patch: Partial<Scene['layers'][number]>) => void;
}) {
  const layer = scene.layers.find((l) => l.id === layerId);
  if (!layer) return null;
  const patch = (p: Partial<Scene['layers'][number]>) => updateLayer(sceneIndex, layerId, p);
  const props = layer.props;

  return (
    <div className="space-y-3">
      <Row label="Name">
        <input
          value={layer.name}
          onChange={(e) => patch({ name: e.target.value })}
          className="flex-1 rounded-lg border border-white/10 bg-white/6 px-2 py-1 text-xs text-gray-200 focus:outline-none"
        />
      </Row>
      <SliderRow label="Opacity" value={layer.opacity} onChange={(v) => patch({ opacity: v })} />
      <Row label="Anchor">
        <SelectInput
          value={layer.layout.anchor}
          options={ANCHOR_POSITIONS}
          onChange={(v) => patch({ layout: { ...layer.layout, anchor: v as Scene['layers'][number]['layout']['anchor'] } })}
        />
      </Row>
      <Row label="Rotate">
        <NumberInput value={layer.rotation} onChange={(v) => patch({ rotation: v })} min={-180} max={180} />
      </Row>
      <Row label="Timing">
        <NumberInput value={layer.start} onChange={(v) => patch({ start: v })} min={0} max={15} step={0.1} />
        <span className="text-gray-600">→</span>
        <NumberInput value={layer.end} onChange={(v) => patch({ end: v })} min={0} max={15} step={0.1} />
      </Row>
      <Row label="Enter">
        <SelectInput value={layer.animation.enter.type} options={ANIMATION_TYPES} onChange={(v) => patch({ animation: { ...layer.animation, enter: { ...layer.animation.enter, type: v as never } } })} />
      </Row>
      <Row label="Exit">
        <SelectInput value={layer.animation.exit.type} options={ANIMATION_TYPES} onChange={(v) => patch({ animation: { ...layer.animation, exit: { ...layer.animation.exit, type: v as never } } })} />
      </Row>
      <Row label="Emphasis">
        <SelectInput
          value={layer.animation.emphasis}
          options={['none', 'pulse', 'shake', 'bounce']}
          onChange={(v) => patch({ animation: { ...layer.animation, emphasis: v as never } })}
        />
      </Row>

      {props.type === 'text' || props.type === 'caption' ? (
        <>
          <div className="border-t border-white/8 pt-3">
            <Row label="Text">
              <textarea
                value={props.text}
                rows={3}
                onChange={(e) => patch({ props: { ...props, text: e.target.value } as never })}
                className="flex-1 resize-none rounded-lg border border-white/10 bg-white/6 px-2 py-1.5 text-xs text-gray-200 focus:outline-none"
              />
            </Row>
            <SliderRow label="Size" value={props.visuals.fontSize} onChange={(v) => patch({ props: { ...props, visuals: { ...props.visuals, fontSize: v } } as never })} min={0.02} max={0.2} step={0.001} display={`${Math.round(props.visuals.fontSize * 1000)}`} />
            <Row label="Color">
              <ColorInput value={props.visuals.color} onChange={(v) => patch({ props: { ...props, visuals: { ...props.visuals, color: v } } as never })} />
            </Row>
            <Row label="Weight">
              <SelectInput
                value={String(props.visuals.fontWeight)}
                options={['400', '500', '600', '700', '800', '900']}
                onChange={(v) => patch({ props: { ...props, visuals: { ...props.visuals, fontWeight: Number(v) } } as never })}
              />
            </Row>
            <Row label="Uppercase">
              <button
                onClick={() => patch({ props: { ...props, visuals: { ...props.visuals, uppercase: !props.visuals.uppercase } } as never })}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${props.visuals.uppercase ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/8 text-gray-400'}`}
              >
                {props.visuals.uppercase ? 'On' : 'Off'}
              </button>
            </Row>
            {props.type === 'caption' ? (
              <>
                <Row label="Highlight">
                  <ColorInput value={props.caption.highlight?.color ?? props.visuals.color} onChange={(v) => patch({ props: { ...props, caption: { ...props.caption, highlight: { color: v } } } as never })} />
                </Row>
                <Row label="Style">
                  <SelectInput value={props.caption.captionStyle} options={['chip', 'plain', 'outline', 'boxed', 'neon']} onChange={(v) => patch({ props: { ...props, caption: { ...props.caption, captionStyle: v as never } } as never })} />
                </Row>
              </>
            ) : null}
          </div>
        </>
      ) : null}

      {props.type === 'image' || props.type === 'video' ? (
        <div className="space-y-2.5 border-t border-white/8 pt-3">
          <MediaPicker
            value={props.media.src}
            onChange={(src) => patch({ props: { ...props, media: { ...props.media, src } } as never })}
          />
          <Row label="Fit">
            <SelectInput value={props.media.fit} options={['cover', 'contain']} onChange={(v) => patch({ props: { ...props, media: { ...props.media, fit: v as never } } as never })} />
          </Row>
          <Row label="Radius">
            <NumberInput value={props.media.radius} onChange={(v) => patch({ props: { ...props, media: { ...props.media, radius: v } } as never })} min={0} max={200} />
          </Row>
          <Row label="Size">
            <NumberInput value={layer.size.w} onChange={(v) => patch({ size: { ...layer.size, w: v } })} min={0.05} max={1} step={0.01} />
            <span className="text-gray-600">×</span>
            <NumberInput value={layer.size.h} onChange={(v) => patch({ size: { ...layer.size, h: v } })} min={0.05} max={1} step={0.01} />
          </Row>
        </div>
      ) : null}

      {props.type === 'shape' ? (
        <div className="space-y-2.5 border-t border-white/8 pt-3">
          <Row label="Kind">
            <SelectInput value={props.shape.kind} options={['rect', 'circle', 'line', 'triangle', 'arrow']} onChange={(v) => patch({ props: { ...props, shape: { ...props.shape, kind: v as never } } as never })} />
          </Row>
          <Row label="Fill">
            <ColorInput value={props.shape.fill} onChange={(v) => patch({ props: { ...props, shape: { ...props.shape, fill: v } } as never })} />
          </Row>
          <Row label="Size">
            <NumberInput value={layer.size.w} onChange={(v) => patch({ size: { ...layer.size, w: v } })} min={0.05} max={1} step={0.01} />
            <span className="text-gray-600">×</span>
            <NumberInput value={layer.size.h} onChange={(v) => patch({ size: { ...layer.size, h: v } })} min={0.05} max={1} step={0.01} />
          </Row>
        </div>
      ) : null}

      {props.type === 'audio' ? (
        <div className="space-y-2.5 border-t border-white/8 pt-3">
          <MediaPicker
            value={props.audio.src}
            onChange={(src) => patch({ props: { ...props, audio: { ...props.audio, src } } as never })}
            accept="audio/*"
          />
          <SliderRow label="Volume" value={props.audio.volume} onChange={(v) => patch({ props: { ...props, audio: { ...props.audio, volume: v } } as never })} />
          <Row label="Fade in">
            <NumberInput value={props.audio.fadeIn} onChange={(v) => patch({ props: { ...props, audio: { ...props.audio, fadeIn: v } } as never })} min={0} max={5} step={0.1} />
          </Row>
          <Row label="Fade out">
            <NumberInput value={props.audio.fadeOut} onChange={(v) => patch({ props: { ...props, audio: { ...props.audio, fadeOut: v } } as never })} min={0} max={5} step={0.1} />
          </Row>
          <Row label="Loop">
            <button
              onClick={() => patch({ props: { ...props, audio: { ...props.audio, loop: !props.audio.loop } } as never })}
              className={`rounded-md px-2 py-1 text-[11px] font-medium ${props.audio.loop ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/8 text-gray-400'}`}
            >
              {props.audio.loop ? 'On' : 'Off'}
            </button>
          </Row>
        </div>
      ) : null}
    </div>
  );
}

function MediaPicker({ value, onChange, accept = 'image/*,video/*' }: { value: string; onChange: (src: string) => void; accept?: string }) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      onChange(dataUrl);
      toast('Media added to this layer', 'success');
    };
    reader.readAsDataURL(file);
  };

  return (
    <Row label="Media">
      <input
        type="file"
        accept={accept}
        className="hidden"
        ref={fileInputRef}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        className="flex-1 truncate rounded-lg border border-white/10 bg-white/6 px-2 py-1.5 text-left text-xs text-gray-400 hover:border-white/25"
        title="Upload from device"
      >
        {value ? 'Replace media' : 'Upload from device'}
      </button>
      {value ? (
        <button onClick={() => onChange('')} className="rounded-md px-1.5 text-xs text-gray-500 hover:text-red-300">
          Clear
        </button>
      ) : null}
    </Row>
  );
}

function createLayerOfType(scene: Scene, type: string): Scene['layers'][number] {
  const id = `layer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const base = {
    id,
    visible: true,
    start: 0,
    end: Math.max(1, scene.duration),
    layout: { anchor: 'center' as const, offsetX: 0, offsetY: 0 },
    size: { w: 0.7, h: 0.4 },
    rotation: 0,
    opacity: 1,
    animation: {
      enter: { type: 'fade' as const, duration: 0.3, easing: 'easeOut' as const },
      exit: { type: 'fade' as const, duration: 0.2, easing: 'easeIn' as const },
      emphasis: 'none' as const,
    },
  };

  switch (type) {
    case 'caption':
      return { ...base, type: 'caption' as const, name: 'Caption', props: { type: 'caption' as const, text: 'New caption', visuals: { fontFamily: "'Inter', system-ui, sans-serif", fontSize: 0.085, fontWeight: 700, color: '#ffffff', align: 'center' as const, letterSpacing: 0, lineHeight: 1.35, uppercase: false, chip: undefined, stroke: undefined, shadow: undefined }, caption: { captionStyle: 'chip' as const, highlight: { color: '#ff3d9a' } } } };
    case 'text':
      return { ...base, type: 'text' as const, name: 'Text', props: { type: 'text' as const, text: 'New text', visuals: { fontFamily: "'Inter', system-ui, sans-serif", fontSize: 0.06, fontWeight: 700, color: '#ffffff', align: 'center' as const, letterSpacing: 0, lineHeight: 1.3, uppercase: false, chip: undefined, stroke: undefined, shadow: undefined } } };
    case 'image':
      return { ...base, type: 'image' as const, name: 'Image', props: { type: 'image' as const, media: { src: '', fit: 'cover' as const, radius: 12, border: undefined } } };
    case 'video':
      return { ...base, type: 'video' as const, name: 'Video', props: { type: 'video' as const, media: { src: '', fit: 'cover' as const, radius: 12, border: undefined } } };
    case 'shape':
      return { ...base, type: 'shape' as const, name: 'Shape', props: { type: 'shape' as const, shape: { kind: 'rect' as const, fill: 'rgba(255,255,255,0.15)', stroke: undefined, radius: 16 } } };
    case 'audio':
      return { ...base, type: 'audio' as const, name: 'Audio', props: { type: 'audio' as const, audio: { src: '', volume: 1, fadeIn: 0.2, fadeOut: 0.5, loop: false } } };
    default:
      return { ...base, type: 'text' as const, name: 'Text', props: { type: 'text' as const, text: 'New text', visuals: { fontFamily: "'Inter', system-ui, sans-serif", fontSize: 0.06, fontWeight: 700, color: '#ffffff', align: 'center' as const, letterSpacing: 0, lineHeight: 1.3, uppercase: false, chip: undefined, stroke: undefined, shadow: undefined } } };
  }
}

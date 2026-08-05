import { z } from 'zod';

// Runtime validation mirrors of the domain types. Used by the server to
// validate API payloads and by the AI pipeline to validate model output.

export const AspectSchema = z.enum(['9:16', '1:1', '16:9']);
export const PlatformSchema = z.enum(['tiktok', 'shorts', 'reels', 'x', 'youtube']);
export const ToneSchema = z.enum([
  'energetic',
  'calm',
  'educational',
  'inspirational',
  'humorous',
  'dramatic',
  'professional',
]);
export const SceneKindSchema = z.enum(['hook', 'content', 'cta', 'outro']);
export const ProjectStatusSchema = z.enum(['draft', 'ready', 'exporting', 'exported']);

export const VideoConfigSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  fps: z.number().int().positive(),
  aspect: AspectSchema,
});

export const EasingSchema = z.enum(['linear', 'easeIn', 'easeOut', 'easeInOut', 'elastic', 'bounce']);
export const AnimationTypeSchema = z.enum([
  'none',
  'fade',
  'slide-up',
  'slide-down',
  'slide-left',
  'slide-right',
  'zoom-in',
  'zoom-out',
  'pop',
  'rise',
  'blur-in',
  'typewriter',
]);
export const EmphasisTypeSchema = z.enum(['none', 'pulse', 'shake', 'bounce']);
export const AnchorPositionSchema = z.enum([
  'center',
  'top',
  'bottom',
  'upper-third',
  'lower-third',
  'center-bottom',
  'left',
  'right',
]);

const AnimationSpecSchema = z.object({
  type: AnimationTypeSchema,
  duration: z.number().min(0),
  easing: EasingSchema,
});

const LayerAnimationSchema = z.object({
  enter: AnimationSpecSchema,
  exit: AnimationSpecSchema,
  emphasis: EmphasisTypeSchema,
});

const LayerLayoutSchema = z.object({
  anchor: AnchorPositionSchema,
  offsetX: z.number(),
  offsetY: z.number(),
});

const TextVisualsSchema = z.object({
  fontFamily: z.string(),
  fontSize: z.number().min(0),
  fontWeight: z.number(),
  color: z.string(),
  align: z.enum(['left', 'center', 'right']),
  letterSpacing: z.number(),
  lineHeight: z.number(),
  uppercase: z.boolean(),
  chip: z
    .object({ color: z.string(), paddingX: z.number(), paddingY: z.number(), radius: z.number() })
    .optional(),
  stroke: z.object({ color: z.string(), width: z.number() }).optional(),
  shadow: z.object({ color: z.string(), blur: z.number(), offsetX: z.number(), offsetY: z.number() }).optional(),
});

const CaptionPropsSchema = z.object({
  type: z.literal('caption'),
  text: z.string(),
  visuals: TextVisualsSchema,
  caption: z.object({
    captionStyle: z.enum(['chip', 'plain', 'outline', 'boxed', 'neon']),
    highlight: z.object({ color: z.string() }).optional(),
  }),
});

const TextLayerPropsSchema = z.object({
  type: z.literal('text'),
  text: z.string(),
  visuals: TextVisualsSchema,
});

const MediaPropsSchema = z.object({
  src: z.string(),
  fit: z.enum(['cover', 'contain']),
  radius: z.number(),
  border: z.object({ color: z.string(), width: z.number() }).optional(),
});

const MediaLayerPropsSchema = z.object({
  type: z.enum(['image', 'video']),
  media: MediaPropsSchema,
});

const ShapePropsSchema = z.object({
  kind: z.enum(['rect', 'circle', 'line', 'triangle', 'arrow']),
  fill: z.string(),
  stroke: z.object({ color: z.string(), width: z.number() }).optional(),
  radius: z.number(),
});

const ShapeLayerPropsSchema = z.object({
  type: z.literal('shape'),
  shape: ShapePropsSchema,
});

const AudioPropsSchema = z.object({
  src: z.string(),
  volume: z.number().min(0).max(1),
  fadeIn: z.number(),
  fadeOut: z.number(),
  loop: z.boolean(),
});

const AudioLayerPropsSchema = z.object({
  type: z.literal('audio'),
  audio: AudioPropsSchema,
});

export const LayerPropsSchema = z.discriminatedUnion('type', [
  CaptionPropsSchema,
  TextLayerPropsSchema,
  MediaLayerPropsSchema,
  ShapeLayerPropsSchema,
  AudioLayerPropsSchema,
]);

export const LayerSchema = z.object({
  id: z.string(),
  type: z.enum(['caption', 'text', 'image', 'video', 'shape', 'audio']),
  name: z.string(),
  visible: z.boolean(),
  start: z.number(),
  end: z.number(),
  layout: LayerLayoutSchema,
  size: z.object({ w: z.number(), h: z.number() }),
  rotation: z.number(),
  opacity: z.number().min(0).max(1),
  animation: LayerAnimationSchema,
  props: LayerPropsSchema,
});

const BackgroundSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('gradient'), from: z.string(), to: z.string(), angle: z.number(), animated: z.boolean() }),
  z.object({ type: z.literal('solid'), color: z.string() }),
  z.object({ type: z.literal('media'), src: z.string(), fit: z.enum(['cover', 'contain']), dim: z.number() }),
]);

const TransitionSchema = z.object({
  type: z.enum(['none', 'fade', 'slide-left', 'slide-up', 'zoom', 'wipe']),
  duration: z.number(),
});

export const SceneSchema = z.object({
  id: z.string(),
  title: z.string(),
  kind: SceneKindSchema,
  duration: z.number().min(0.25),
  narration: z.string(),
  background: BackgroundSchema,
  layers: z.array(LayerSchema),
  transition: TransitionSchema,
});

export const ScriptBeatSchema = z.object({
  id: z.string(),
  kind: SceneKindSchema,
  sceneTitle: z.string(),
  narration: z.string(),
  visualHint: z.string(),
  keywords: z.array(z.string()),
  duration: z.number(),
});

export const GeneratedScriptSchema = z.object({
  idea: z.string(),
  title: z.string(),
  hook: z.string(),
  beats: z.array(ScriptBeatSchema),
  cta: z.string(),
  totalDuration: z.number(),
  suggestedHashtags: z.array(z.string()),
  suggestedDescription: z.string(),
  tone: ToneSchema,
  platform: PlatformSchema,
  targetLength: z.number(),
});

export const ProjectSchema = z.object({
  id: z.string(),
  title: z.string(),
  idea: z.string(),
  status: ProjectStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  videoConfig: VideoConfigSchema,
  styleId: z.string(),
  script: GeneratedScriptSchema,
  scenes: z.array(SceneSchema),
  thumbnail: z.string().optional(),
});

export const GenerationRequestSchema = z.object({
  idea: z.string().min(3, 'Idea must be at least 3 characters'),
  platform: PlatformSchema,
  tone: ToneSchema,
  targetLength: z.number().min(15).max(180),
  templateId: z.string().optional(),
  styleId: z.string().optional(),
});

export const CreateProjectRequestSchema = z.object({
  title: z.string().max(120).optional(),
  idea: z.string().min(3),
  platform: PlatformSchema,
  tone: ToneSchema,
  targetLength: z.number().min(15).max(180),
  templateId: z.string().optional(),
  styleId: z.string().optional(),
});

export const RefineRequestSchema = z.object({
  instructions: z.string().min(3).max(500),
  scope: z.enum(['script', 'scene']),
  sceneId: z.string().optional(),
});

export type ProjectDto = z.infer<typeof ProjectSchema>;
export type SceneDto = z.infer<typeof SceneSchema>;
export type LayerDto = z.infer<typeof LayerSchema>;
export type GeneratedScriptDto = z.infer<typeof GeneratedScriptSchema>;

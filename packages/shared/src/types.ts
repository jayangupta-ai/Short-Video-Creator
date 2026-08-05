// Core domain model for ShortCraft.
// Everything a creator touches — project, script, storyboard, scenes, layers —
// is described by these types. `schema.ts` mirrors them as runtime-validated
// zod schemas so both apps and the AI pipeline share one contract.

export type Aspect = '9:16' | '1:1' | '16:9';
export type Platform = 'tiktok' | 'shorts' | 'reels' | 'x' | 'youtube';
export type Tone = 'energetic' | 'calm' | 'educational' | 'inspirational' | 'humorous' | 'dramatic' | 'professional';
export type SceneKind = 'hook' | 'content' | 'cta' | 'outro';
export type ProjectStatus = 'draft' | 'ready' | 'exporting' | 'exported';
export type AiProviderStatus = 'offline' | 'configured' | 'unavailable';

// ---------------------------------------------------------------------------
// Video configuration
// ---------------------------------------------------------------------------

export interface VideoConfig {
  width: number;
  height: number;
  fps: number;
  aspect: Aspect;
}

export const ASPECT_SIZES: Record<Aspect, { width: number; height: number }> = {
  '9:16': { width: 1080, height: 1920 },
  '1:1': { width: 1080, height: 1080 },
  '16:9': { width: 1920, height: 1080 },
};

// ---------------------------------------------------------------------------
// Style system
// ---------------------------------------------------------------------------

export type CaptionStyle = 'chip' | 'plain' | 'outline' | 'boxed' | 'neon';

export interface StylePreset {
  id: string;
  name: string;
  description: string;
  backgroundFrom: string;
  backgroundTo: string;
  accent: string;
  text: string;
  muted: string;
  fontFamily: string;
  fontFamilyAccent: string;
  captionStyle: CaptionStyle;
  captionHighlight: string;
  tags: string[];
}

// ---------------------------------------------------------------------------
// Backgrounds
// ---------------------------------------------------------------------------

export type Background =
  | { type: 'gradient'; from: string; to: string; angle: number; animated: boolean }
  | { type: 'solid'; color: string }
  | { type: 'media'; src: string; fit: 'cover' | 'contain'; dim: number };

// ---------------------------------------------------------------------------
// Layers
// ---------------------------------------------------------------------------

export type LayerType = 'caption' | 'text' | 'image' | 'video' | 'shape' | 'audio';

export type Easing = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'elastic' | 'bounce';

export type AnimationType =
  | 'none'
  | 'fade'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-in'
  | 'zoom-out'
  | 'pop'
  | 'rise'
  | 'blur-in'
  | 'typewriter';

export type EmphasisType = 'none' | 'pulse' | 'shake' | 'bounce';

export interface AnimationSpec {
  type: AnimationType;
  duration: number;
  easing: Easing;
}

export interface LayerAnimation {
  enter: AnimationSpec;
  exit: AnimationSpec;
  emphasis: EmphasisType;
}

export type AnchorPosition =
  | 'center'
  | 'top'
  | 'bottom'
  | 'upper-third'
  | 'lower-third'
  | 'center-bottom'
  | 'left'
  | 'right';

export interface LayerLayout {
  anchor: AnchorPosition;
  offsetX: number; // fraction of canvas width, -0.5..0.5
  offsetY: number; // fraction of canvas height, -0.5..0.5
}

export interface TextVisuals {
  fontFamily: string;
  fontSize: number; // relative to canvas height (0..1)
  fontWeight: number;
  color: string;
  align: 'left' | 'center' | 'right';
  letterSpacing: number; // px at 1080 height, scaled
  lineHeight: number;
  uppercase: boolean;
  chip?: { color: string; paddingX: number; paddingY: number; radius: number };
  stroke?: { color: string; width: number };
  shadow?: { color: string; blur: number; offsetX: number; offsetY: number };
}

export interface CaptionStyleProps {
  captionStyle: CaptionStyle;
  highlight?: { color: string };
}

export interface MediaProps {
  src: string;
  fit: 'cover' | 'contain';
  radius: number;
  border?: { color: string; width: number };
}

export type ShapeKind = 'rect' | 'circle' | 'line' | 'triangle' | 'arrow';

export interface ShapeProps {
  kind: ShapeKind;
  fill: string;
  stroke?: { color: string; width: number };
  radius: number;
}

export interface AudioProps {
  src: string;
  volume: number; // 0..1
  fadeIn: number;
  fadeOut: number;
  loop: boolean;
}

export type LayerProps =
  | { type: 'caption'; text: string; visuals: TextVisuals; caption: CaptionStyleProps }
  | { type: 'text'; text: string; visuals: TextVisuals }
  | { type: 'image' | 'video'; media: MediaProps }
  | { type: 'shape'; shape: ShapeProps }
  | { type: 'audio'; audio: AudioProps };

export interface Layer {
  id: string;
  type: LayerType;
  name: string;
  visible: boolean;
  start: number; // seconds, relative to scene start
  end: number;
  layout: LayerLayout;
  size: { w: number; h: number }; // fraction of canvas (0..1)
  rotation: number;
  opacity: number;
  animation: LayerAnimation;
  props: LayerProps;
}

// ---------------------------------------------------------------------------
// Scene graph
// ---------------------------------------------------------------------------

export type TransitionType = 'none' | 'fade' | 'slide-left' | 'slide-up' | 'zoom' | 'wipe';

export interface SceneTransition {
  type: TransitionType;
  duration: number;
}

export interface Scene {
  id: string;
  title: string;
  kind: SceneKind;
  duration: number; // seconds
  narration: string;
  background: Background;
  layers: Layer[];
  transition: SceneTransition;
}

// ---------------------------------------------------------------------------
// Script (the editorial layer the AI produces)
// ---------------------------------------------------------------------------

export interface ScriptBeat {
  id: string;
  kind: SceneKind;
  sceneTitle: string;
  narration: string;
  visualHint: string;
  keywords: string[];
  duration: number;
}

export interface GeneratedScript {
  idea: string;
  title: string;
  hook: string;
  beats: ScriptBeat[];
  cta: string;
  totalDuration: number;
  suggestedHashtags: string[];
  suggestedDescription: string;
  tone: Tone;
  platform: Platform;
  targetLength: number;
}

// ---------------------------------------------------------------------------
// Project
// ---------------------------------------------------------------------------

export interface Project {
  id: string;
  title: string;
  idea: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
  videoConfig: VideoConfig;
  styleId: string;
  script: GeneratedScript;
  scenes: Scene[];
  thumbnail?: string;
}

// ---------------------------------------------------------------------------
// Templates & AI generation inputs
// ---------------------------------------------------------------------------

export interface TemplateBeat {
  kind: SceneKind;
  label: string;
  durationRatio: number;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  beats: TemplateBeat[];
}

export interface GenerationRequest {
  idea: string;
  platform: Platform;
  tone: Tone;
  targetLength: number; // seconds
  templateId?: string;
  styleId?: string;
}

// ---------------------------------------------------------------------------
// API contracts
// ---------------------------------------------------------------------------

export interface GenerationResult {
  script: GeneratedScript;
  scenes: Scene[];
  styleId: string;
  source: 'ai' | 'offline';
  warnings?: string[];
}

export interface CreateProjectRequest {
  title?: string;
  idea: string;
  platform: Platform;
  tone: Tone;
  targetLength: number;
  templateId?: string;
  styleId?: string;
}

export interface RefineRequest {
  instructions: string;
  scope: 'script' | 'scene';
  sceneId?: string;
}

export interface ApiProjectSummary {
  id: string;
  title: string;
  idea: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
  styleId: string;
  durationSeconds: number;
  sceneCount: number;
}

export interface SystemStatus {
  provider: AiProviderStatus;
  providerLabel: string;
  model: string;
  offline: boolean;
  version: string;
}

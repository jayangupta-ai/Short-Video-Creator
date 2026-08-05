import type { GeneratedScript, Scene, StylePreset, VideoConfig } from './types.js';
import { CAPTION_FONT_RATIO, HOOK_FONT_RATIO, TITLE_FONT_RATIO, getStylePreset } from './constants.js';
import { uid } from './utils.js';

// Converts an editorial script into a renderable scene graph. Both the
// online/offline generation paths and the editor share this builder, so a
// script always maps to the same professional default look.

export interface StoryboardOptions {
  styleId: string;
  config: VideoConfig;
}

function sceneBackground(preset: StylePreset, index: number) {
  const variants: Array<[string, string]> = [
    [preset.backgroundFrom, preset.backgroundTo],
    [preset.backgroundTo, preset.backgroundFrom],
    [preset.backgroundFrom, preset.accent],
  ];
  const [from, to] = variants[index % variants.length]!;
  return {
    type: 'gradient' as const,
    from,
    to,
    angle: index % 2 === 0 ? 135 : 45,
    animated: true,
  };
}

function baseCaptionVisuals(preset: StylePreset) {
  return {
    fontFamily: preset.fontFamilyAccent,
    fontSize: CAPTION_FONT_RATIO,
    fontWeight: 700,
    color: preset.text,
    align: 'center' as const,
    letterSpacing: -0.5,
    lineHeight: 1.35,
    uppercase: false,
    chip: { color: 'rgba(0,0,0,0.28)', paddingX: 14, paddingY: 10, radius: 14 },
    stroke: undefined,
    shadow: { color: 'rgba(0,0,0,0.35)', blur: 18, offsetX: 0, offsetY: 3 },
  };
}

function captionLayer(preset: StylePreset, text: string, duration: number): Scene['layers'][number] {
  return {
    id: uid('layer_cap'),
    type: 'caption',
    name: 'Caption',
    visible: true,
    start: 0.25,
    end: Math.max(0.5, duration - 0.2),
    layout: { anchor: 'lower-third', offsetX: 0, offsetY: 0.02 },
    size: { w: 0.9, h: 0.3 },
    rotation: 0,
    opacity: 1,
    animation: {
      enter: { type: 'fade', duration: 0.25, easing: 'easeOut' },
      exit: { type: 'fade', duration: 0.2, easing: 'easeIn' },
      emphasis: 'none',
    },
    props: {
      type: 'caption',
      text,
      visuals: baseCaptionVisuals(preset),
      caption: { captionStyle: preset.captionStyle, highlight: { color: preset.captionHighlight } },
    },
  };
}

function titleLayer(preset: StylePreset, text: string, opts: { anchor: 'top' | 'center' | 'center-bottom'; sizeRatio: number }): Scene['layers'][number] {
  return {
    id: uid('layer_title'),
    type: 'text',
    name: 'Title',
    visible: true,
    start: 0,
    end: 6,
    layout: { anchor: opts.anchor, offsetX: 0, offsetY: 0 },
    size: { w: 0.9, h: 0.3 },
    rotation: 0,
    opacity: 1,
    animation: {
      enter: { type: 'slide-down', duration: 0.35, easing: 'easeOut' },
      exit: { type: 'fade', duration: 0.25, easing: 'easeIn' },
      emphasis: 'none',
    },
    props: {
      type: 'text',
      text,
      visuals: {
        fontFamily: preset.fontFamilyAccent,
        fontSize: opts.sizeRatio,
        fontWeight: 800,
        color: preset.accent,
        align: 'center',
        letterSpacing: 2,
        lineHeight: 1.15,
        uppercase: true,
        chip: undefined,
        stroke: undefined,
        shadow: { color: 'rgba(0,0,0,0.3)', blur: 16, offsetX: 0, offsetY: 2 },
      },
    },
  };
}

function hookLayer(preset: StylePreset, hookText: string): Scene['layers'][number] {
  return {
    id: uid('layer_hook'),
    type: 'text',
    name: 'Hook',
    visible: true,
    start: 0.15,
    end: 4.5,
    layout: { anchor: 'center', offsetX: 0, offsetY: -0.04 },
    size: { w: 0.9, h: 0.4 },
    rotation: 0,
    opacity: 1,
    animation: {
      enter: { type: 'zoom-in', duration: 0.4, easing: 'easeOut' },
      exit: { type: 'fade', duration: 0.2, easing: 'easeIn' },
      emphasis: 'pulse',
    },
    props: {
      type: 'text',
      text: hookText,
      visuals: {
        fontFamily: preset.fontFamilyAccent,
        fontSize: HOOK_FONT_RATIO,
        fontWeight: 800,
        color: preset.text,
        align: 'center',
        letterSpacing: -0.5,
        lineHeight: 1.22,
        uppercase: false,
        chip: undefined,
        stroke: undefined,
        shadow: { color: 'rgba(0,0,0,0.4)', blur: 22, offsetX: 0, offsetY: 3 },
      },
    },
  };
}

function hashtagLayer(preset: StylePreset, hashtags: string[]): Scene['layers'][number] {
  return {
    id: uid('layer_hashtags'),
    type: 'text',
    name: 'Hashtags',
    visible: true,
    start: 0.3,
    end: 8,
    layout: { anchor: 'bottom', offsetX: 0, offsetY: 0 },
    size: { w: 0.9, h: 0.16 },
    rotation: 0,
    opacity: 1,
    animation: {
      enter: { type: 'slide-up', duration: 0.35, easing: 'easeOut' },
      exit: { type: 'none', duration: 0, easing: 'linear' },
      emphasis: 'none',
    },
    props: {
      type: 'text',
      text: hashtags.slice(0, 4).join('  '),
      visuals: {
        fontFamily: preset.fontFamilyAccent,
        fontSize: 0.036,
        fontWeight: 600,
        color: preset.accent,
        align: 'center',
        letterSpacing: 1,
        lineHeight: 1.3,
        uppercase: false,
        chip: undefined,
        stroke: undefined,
        shadow: { color: 'rgba(0,0,0,0.35)', blur: 12, offsetX: 0, offsetY: 2 },
      },
    },
  };
}

export function buildStoryboard(script: GeneratedScript, options: StoryboardOptions): Scene[] {
  const preset = getStylePreset(options.styleId);
  const scenes: Scene[] = [];

  script.beats.forEach((beat, index) => {
    const duration = Math.max(2, beat.duration);
    const layers: Scene['layers'] = [captionLayer(preset, beat.narration, duration)];

    if (beat.kind === 'hook') {
      layers.unshift(titleLayer(preset, beat.sceneTitle, { anchor: 'top', sizeRatio: TITLE_FONT_RATIO }));
      layers.push(hookLayer(preset, script.hook));
    } else if (beat.kind === 'cta') {
      layers.unshift(titleLayer(preset, 'Follow for more', { anchor: 'top', sizeRatio: TITLE_FONT_RATIO }));
      layers.push(hashtagLayer(preset, script.suggestedHashtags));
    } else {
      layers.unshift(titleLayer(preset, beat.sceneTitle, { anchor: 'top', sizeRatio: TITLE_FONT_RATIO }));
    }

    scenes.push({
      id: uid('scene'),
      title: beat.sceneTitle,
      kind: beat.kind,
      duration,
      narration: beat.narration,
      background: sceneBackground(preset, index),
      layers,
      transition: { type: 'fade', duration: 0.25 },
    });
  });

  return scenes;
}

// Apply a script edit to an existing storyboard in place, preserving any
// manual scene/layer customization. Keeps captions and titles in sync with
// the editorial script without clobbering user edits.
export function syncStoryboardToScript(scenes: Scene[], script: GeneratedScript): Scene[] {
  return scenes.map((scene, i) => {
    const beat = script.beats[i];
    if (!beat) return scene;

    const layers = scene.layers.map((layer) => {
      if (layer.type === 'caption') {
        const props = layer.props as Extract<Scene['layers'][number]['props'], { type: 'caption' }>;
        return { ...layer, props: { ...props, text: beat.narration } };
      }
      return layer;
    });

    return {
      ...scene,
      title: beat.sceneTitle,
      kind: beat.kind,
      duration: Math.max(2, beat.duration),
      narration: beat.narration,
      layers,
    };
  });
}

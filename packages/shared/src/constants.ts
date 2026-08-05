import type { Platform, StylePreset, Tone } from './types.js';

// Curated, production-quality style presets. Each preset defines a full
// visual identity (background, accents, typography) that the storyboard
// generator and the renderer both consume.

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'midnight-neon',
    name: 'Midnight Neon',
    description: 'Dark, high-contrast gradients with electric accents. Great for hooks and tech content.',
    backgroundFrom: '#0b1026',
    backgroundTo: '#1b0b3b',
    accent: '#ff3d9a',
    text: '#ffffff',
    muted: '#b6c0ff',
    fontFamily: "'Inter', system-ui, sans-serif",
    fontFamilyAccent: "'Space Grotesk', 'Inter', system-ui, sans-serif",
    captionStyle: 'chip',
    captionHighlight: '#ff3d9a',
    tags: ['dark', 'tech', 'energetic'],
  },
  {
    id: 'crimson-force',
    name: 'Crimson Force',
    description: 'Bold red-to-black energy. High urgency, ideal for motivation and sports.',
    backgroundFrom: '#2a060e',
    backgroundTo: '#12040a',
    accent: '#ff4d2e',
    text: '#ffffff',
    muted: '#ffb3a3',
    fontFamily: "'Inter', system-ui, sans-serif",
    fontFamilyAccent: "'Bebas Neue', 'Arial Narrow', sans-serif",
    captionStyle: 'outline',
    captionHighlight: '#ff4d2e',
    tags: ['bold', 'motivation', 'energy'],
  },
  {
    id: 'soft-archive',
    name: 'Soft Archive',
    description: 'Warm cream and paper tones. Approachable, educational, storytelling.',
    backgroundFrom: '#f7efdf',
    backgroundTo: '#e8d9bd',
    accent: '#1f6f8b',
    text: '#1d1a16',
    muted: '#6b6255',
    fontFamily: "'Source Serif 4', Georgia, serif",
    fontFamilyAccent: "'Archivo', 'Inter', sans-serif",
    captionStyle: 'plain',
    captionHighlight: '#1f6f8b',
    tags: ['warm', 'educational', 'story'],
  },
  {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    description: 'Cool blue gradients. Calm, professional, wellness-focused.',
    backgroundFrom: '#041e33',
    backgroundTo: '#0a4d68',
    accent: '#35e0c0',
    text: '#ffffff',
    muted: '#9fd8ef',
    fontFamily: "'Inter', system-ui, sans-serif",
    fontFamilyAccent: "'Space Grotesk', 'Inter', system-ui, sans-serif",
    captionStyle: 'boxed',
    captionHighlight: '#35e0c0',
    tags: ['calm', 'wellness', 'professional'],
  },
  {
    id: 'sunset-ink',
    name: 'Sunset Ink',
    description: 'Vivid sunset gradients with cream text. Lifestyle and travel.',
    backgroundFrom: '#3b0a45',
    backgroundTo: '#f26b38',
    accent: '#ffd166',
    text: '#fff7ec',
    muted: '#ffd9c2',
    fontFamily: "'Poppins', system-ui, sans-serif",
    fontFamilyAccent: "'Poppins', system-ui, sans-serif",
    captionStyle: 'chip',
    captionHighlight: '#ffd166',
    tags: ['lifestyle', 'travel', 'vivid'],
  },
  {
    id: 'graphite-lab',
    name: 'Graphite Lab',
    description: 'Monochrome minimal with a single acid accent. Editorial and premium.',
    backgroundFrom: '#141414',
    backgroundTo: '#2b2b2b',
    accent: '#d7ff3e',
    text: '#f5f5f5',
    muted: '#9b9b9b',
    fontFamily: "'Inter', system-ui, sans-serif",
    fontFamilyAccent: "'Archivo', 'Inter', system-ui, sans-serif",
    captionStyle: 'plain',
    captionHighlight: '#d7ff3e',
    tags: ['minimal', 'editorial', 'premium'],
  },
  {
    id: 'pastel-pop',
    name: 'Pastel Pop',
    description: 'Light, playful pastels with a punchy accent. Casual, fun, lifestyle.',
    backgroundFrom: '#ffdde1',
    backgroundTo: '#d7f0ff',
    accent: '#ff6fb5',
    text: '#35324a',
    muted: '#7c7990',
    fontFamily: "'Poppins', system-ui, sans-serif",
    fontFamilyAccent: "'Poppins', system-ui, sans-serif",
    captionStyle: 'boxed',
    captionHighlight: '#ff6fb5',
    tags: ['playful', 'casual', 'bright'],
  },
  {
    id: 'aurora',
    name: 'Aurora',
    description: 'Deep space with aurora-green accents. Science, tech, deep dives.',
    backgroundFrom: '#030712',
    backgroundTo: '#0b3b2e',
    accent: '#6ef2c1',
    text: '#eafff6',
    muted: '#9ad9c6',
    fontFamily: "'Space Grotesk', 'Inter', system-ui, sans-serif",
    fontFamilyAccent: "'Space Grotesk', 'Inter', system-ui, sans-serif",
    captionStyle: 'neon',
    captionHighlight: '#6ef2c1',
    tags: ['science', 'space', 'tech'],
  },
];

export const DEFAULT_STYLE_ID = 'midnight-neon';

export function getStylePreset(id: string): StylePreset {
  return STYLE_PRESETS.find((s) => s.id === id) ?? STYLE_PRESETS[0]!;
}

// ---------------------------------------------------------------------------
// Tone & platform metadata
// ---------------------------------------------------------------------------

export const TONES: Tone[] = [
  'energetic',
  'calm',
  'educational',
  'inspirational',
  'humorous',
  'dramatic',
  'professional',
];

export const TONE_LABELS: Record<Tone, string> = {
  energetic: 'Energetic',
  calm: 'Calm',
  educational: 'Educational',
  inspirational: 'Inspirational',
  humorous: 'Humorous',
  dramatic: 'Dramatic',
  professional: 'Professional',
};

export const PLATFORMS: Platform[] = ['tiktok', 'shorts', 'reels', 'x', 'youtube'];

export const PLATFORM_LABELS: Record<Platform, string> = {
  tiktok: 'TikTok',
  shorts: 'YouTube Shorts',
  reels: 'Instagram Reels',
  x: 'X / Twitter',
  youtube: 'YouTube',
};

export const PLATFORM_HASHTAG_STYLE: Record<Platform, string> = {
  tiktok: 'campaign',
  shorts: 'search',
  reels: 'broad',
  x: 'minimal',
  youtube: 'descriptive',
};

export const DURATION_OPTIONS = [15, 30, 45, 60, 90];

// Speaking rate: ~2.4 words/second for clear short-form narration.
export const WORDS_PER_SECOND = 2.4;
export const MAX_SCENE_DURATION = 15;
export const MIN_SCENE_DURATION = 2;

export const CAPTION_FONT_RATIO = 0.085; // relative to canvas height
export const HOOK_FONT_RATIO = 0.1;
export const TITLE_FONT_RATIO = 0.055;

export const FONT_STACKS: Record<string, string> = {
  Inter: "'Inter', system-ui, sans-serif",
  Poppins: "'Poppins', 'Inter', system-ui, sans-serif",
  'Space Grotesk': "'Space Grotesk', 'Inter', system-ui, sans-serif",
  Archivo: "'Archivo', 'Inter', system-ui, sans-serif",
  'Source Serif 4': "'Source Serif 4', Georgia, serif",
  'Bebas Neue': "'Bebas Neue', 'Arial Narrow', sans-serif",
  Montserrat: "'Montserrat', 'Inter', system-ui, sans-serif",
};

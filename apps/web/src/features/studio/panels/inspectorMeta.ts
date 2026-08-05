import { STYLE_PRESETS } from '@shortcraft/shared';

export { STYLE_PRESETS };

export const LAYER_TYPES = ['caption', 'text', 'image', 'video', 'shape', 'audio'];

export const ANCHOR_POSITIONS = [
  'center',
  'top',
  'bottom',
  'upper-third',
  'lower-third',
  'center-bottom',
  'left',
  'right',
];

export const ANIMATION_TYPES = [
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
];

export const TRANSITION_TYPES = [
  { value: 'none', label: 'None' },
  { value: 'fade', label: 'Fade' },
  { value: 'slide-left', label: 'Slide left' },
  { value: 'slide-up', label: 'Slide up' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'wipe', label: 'Wipe' },
];

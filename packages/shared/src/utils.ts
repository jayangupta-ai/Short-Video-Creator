import type { ScriptBeat } from './types.js';
import { MAX_SCENE_DURATION, MIN_SCENE_DURATION } from './constants.js';

// General-purpose helpers shared by every package.

let counter = 0;

export function uid(prefix = 'id'): string {
  counter = (counter + 1) % 1_000_000;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampDuration(seconds: number): number {
  return clamp(Math.round(seconds * 10) / 10, MIN_SCENE_DURATION, MAX_SCENE_DURATION);
}

export function sum(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0);
}

// ---------------------------------------------------------------------------
// Narration timing
// ---------------------------------------------------------------------------

export interface WordTiming {
  text: string;
  start: number;
  end: number;
}

// Distribute narration across a scene's duration at the word level.
// Punctuation introduces small beats; longer words get proportionally more time.
export function wordTimings(text: string, duration: number): WordTiming[] {
  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return [];

  const pieces = words.map((word) => {
    const hasPause = /[.,!?;:]$/.test(word);
    const weight = Math.max(1, word.length / 4) + (hasPause ? 0.35 : 0);
    return { word, weight, hasPause };
  });
  const totalWeight = pieces.reduce((a, p) => a + p.weight, 0);

  let cursor = 0;
  return pieces.map((p) => {
    const start = cursor;
    cursor += (p.weight / totalWeight) * duration;
    return { text: p.word, start, end: cursor };
  });
}

// Estimate the narration duration for a given word count.
export function estimateDuration(words: number, wordsPerSecond = 2.4): number {
  return Math.max(MIN_SCENE_DURATION, words / wordsPerSecond);
}

export function beatWordCount(beat: ScriptBeat): number {
  return beat.narration.trim().split(/\s+/).filter(Boolean).length;
}

// Distribute narration across beats proportionally, respecting min/max bounds.
export function distributeDurations(beats: ScriptBeat[], targetLength: number): ScriptBeat[] {
  const words = beats.map(beatWordCount);
  const totalWords = sum(words) || 1;

  return beats.map((beat, i) => {
    const proportional = (words[i]! / totalWords) * targetLength;
    return { ...beat, duration: clampDuration(proportional) };
  });
}

// Slice narration text to fit within `maxWords`, keeping sentence boundaries where possible.
export function truncateToWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return text.trim();
  const slice = words.slice(0, maxWords).join(' ');
  const lastPeriod = slice.lastIndexOf('. ');
  if (lastPeriod > slice.length * 0.4) {
    return slice.slice(0, lastPeriod + 1);
  }
  return `${slice}…`;
}

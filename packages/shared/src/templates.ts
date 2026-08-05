import type { Template } from './types.js';

// Short-form video structural templates. Each template defines the beat
// architecture the storyboard generator follows, tuned for retention:
// a grabby hook in the first 3 seconds, escalating value beats, and a CTA.

export const TEMPLATES: Template[] = [
  {
    id: 'classic-hook',
    name: 'Classic Hook',
    description: 'Open with a bold claim or question, deliver value, end with a follow CTA. The workhorse.',
    beats: [
      { kind: 'hook', label: 'Hook', durationRatio: 0.16 },
      { kind: 'content', label: 'Value 1', durationRatio: 0.2 },
      { kind: 'content', label: 'Value 2', durationRatio: 0.2 },
      { kind: 'content', label: 'Value 3', durationRatio: 0.2 },
      { kind: 'content', label: 'Value 4', durationRatio: 0.12 },
      { kind: 'cta', label: 'CTA', durationRatio: 0.12 },
    ],
  },
  {
    id: 'myth-vs-truth',
    name: 'Myth vs Truth',
    description: 'Debunk a common belief with escalating reveals. High engagement for educational niches.',
    beats: [
      { kind: 'hook', label: 'The Myth', durationRatio: 0.15 },
      { kind: 'content', label: 'Reveal 1', durationRatio: 0.2 },
      { kind: 'content', label: 'Reveal 2', durationRatio: 0.2 },
      { kind: 'content', label: 'The Truth', durationRatio: 0.18 },
      { kind: 'content', label: 'Why It Works', durationRatio: 0.15 },
      { kind: 'cta', label: 'CTA', durationRatio: 0.12 },
    ],
  },
  {
    id: 'listicle',
    name: 'Top Tips / Listicle',
    description: '"X ways to Y" — numbered value points with a strong opener and close.',
    beats: [
      { kind: 'hook', label: 'Opener', durationRatio: 0.14 },
      { kind: 'content', label: 'Tip 1', durationRatio: 0.18 },
      { kind: 'content', label: 'Tip 2', durationRatio: 0.18 },
      { kind: 'content', label: 'Tip 3', durationRatio: 0.18 },
      { kind: 'content', label: 'Tip 4', durationRatio: 0.18 },
      { kind: 'cta', label: 'CTA', durationRatio: 0.14 },
    ],
  },
  {
    id: 'story-arc',
    name: 'Story Arc',
    description: 'Setup, tension, payoff. Best for personal stories and case studies.',
    beats: [
      { kind: 'hook', label: 'Cold Open', durationRatio: 0.16 },
      { kind: 'content', label: 'Setup', durationRatio: 0.2 },
      { kind: 'content', label: 'Rising Action', durationRatio: 0.22 },
      { kind: 'content', label: 'Payoff', durationRatio: 0.2 },
      { kind: 'content', label: 'Lesson', durationRatio: 0.12 },
      { kind: 'cta', label: 'CTA', durationRatio: 0.1 },
    ],
  },
  {
    id: 'quick-tips',
    name: 'Quick Tips',
    description: 'Fast, punchy micro-tips for a 30s burst of value.',
    beats: [
      { kind: 'hook', label: 'Hook', durationRatio: 0.2 },
      { kind: 'content', label: 'Tip 1', durationRatio: 0.2 },
      { kind: 'content', label: 'Tip 2', durationRatio: 0.2 },
      { kind: 'content', label: 'Tip 3', durationRatio: 0.2 },
      { kind: 'cta', label: 'CTA', durationRatio: 0.2 },
    ],
  },
  {
    id: 'reveal',
    name: 'The Reveal',
    description: 'Tease a surprising result, then break it down. Great for experiments and hacks.',
    beats: [
      { kind: 'hook', label: 'Teaser', durationRatio: 0.16 },
      { kind: 'content', label: 'Setup', durationRatio: 0.2 },
      { kind: 'content', label: 'Build-up', durationRatio: 0.2 },
      { kind: 'content', label: 'The Reveal', durationRatio: 0.2 },
      { kind: 'content', label: 'Explanation', durationRatio: 0.14 },
      { kind: 'cta', label: 'CTA', durationRatio: 0.1 },
    ],
  },
];

export function getTemplate(id?: string): Template {
  if (id) {
    const found = TEMPLATES.find((t) => t.id === id);
    if (found) return found;
  }
  return TEMPLATES[0]!;
}

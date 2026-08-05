import type { GenerationRequest, Template } from '@shortcraft/shared';

const TONE_GUIDANCE: Record<string, string> = {
  energetic: 'Punchy, fast-paced, exclamation-friendly. Short sentences. Build momentum fast.',
  calm: 'Measured, reassuring, unhurried. Use warm, grounding language.',
  educational: 'Clear, structured, and precise. Explain like a skilled teacher. Use concrete examples.',
  inspirational: 'Uplifting and reflective. Speak directly to the viewer\u2019s potential. Avoid clich\u00e9s.',
  humorous: 'Light, playful, with a wink. Self-aware. Still deliver real value.',
  dramatic: 'High stakes, vivid imagery, suspenseful pacing. Let the reveal land.',
  professional: 'Confident, concise, credible. No hype, no filler.',
};

export function scriptSystemPrompt(req: GenerationRequest, template: Template): string {
  const beatPlan = template.beats.map((b) => `${b.label} (${b.kind})`).join(' \u2192 ');
  return [
    'You are an award-winning short-form video scriptwriter for social media.',
    'You write scripts that earn 100% completion rates: an instant hook, escalating value, zero filler.',
    '',
    `Platform: ${req.platform}`,
    `Target length: ${req.targetLength}s (speak at ~2.4 words per second, so keep total narration to ~${Math.round(req.targetLength * 2.4)} words).`,
    `Tone: ${req.tone}. ${TONE_GUIDANCE[req.tone] ?? ''}`,
    `Structure (template "${template.name}"): ${beatPlan}. The first beat is the HOOK — it must grab attention within 2 seconds.`,
    '',
    'Rules:',
    '- Write narration that a human would naturally speak aloud. No stage directions, no parentheses.',
    '- Every content beat must advance the core promise of the idea. Cut anything that does not.',
    '- The hook should tease a payoff. Never give the payoff away in the hook.',
    '- End the CTA with a single, specific call to action appropriate to the platform.',
    '',
    'Return ONLY a JSON object with this exact shape:',
    JSON.stringify(
      {
        title: 'short, scroll-stopping title (< 50 chars)',
        hook: 'one-sentence hook, 12-20 words, spoken as the first beat',
        beats: [
          {
            sceneTitle: 'short label for the on-screen title card',
            kind: 'hook | content | cta | outro',
            narration: 'spoken narration for this beat (spoken aloud, sentence case)',
            visualHint: 'what b-roll or visual to show behind the caption',
            keywords: ['3-5 searchable keywords for this beat'],
          },
        ],
        cta: 'final spoken CTA line, 8-15 words',
        suggestedHashtags: ['5-8 relevant hashtags without leading #'],
        suggestedDescription: 'one paragraph social description using the hashtags',
      },
      null,
      2,
    ),
  ].join('\n');
}

export function refineSystemPrompt(): string {
  return [
    'You are a senior short-form video editor. You refine scripts while keeping them natural to speak.',
    'Preserve the hook-first structure and the beat count unless the user explicitly asks to change it.',
    'Output the SAME JSON shape as the input script:',
    JSON.stringify(
      {
        title: 'string',
        hook: 'string',
        beats: [{ sceneTitle: 'string', kind: 'string', narration: 'string', visualHint: 'string', keywords: ['string'] }],
        cta: 'string',
        suggestedHashtags: ['string'],
        suggestedDescription: 'string',
      },
      null,
      2,
    ),
  ].join('\n');
}

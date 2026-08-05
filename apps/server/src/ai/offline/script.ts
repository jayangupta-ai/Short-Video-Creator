import type { GeneratedScript, GenerationRequest, ScriptBeat, Template, Tone } from '@shortcraft/shared';
import { distributeDurations, estimateDuration, truncateToWords } from '@shortcraft/shared';

// Deterministic, knowledge-free script engine. It produces a coherent,
// retention-structured script from any idea without an LLM. Used as the
// graceful fallback when no AI provider is configured, and as a safety net
// when the LLM output fails validation.

interface Word {
  token: string;
  isStop: boolean;
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'for', 'on', 'in', 'at', 'to', 'of', 'with', 'about',
  'i', 'you', 'we', 'my', 'your', 'our', 'how', 'what', 'why', 'when', 'is', 'are', 'was',
  'be', 'do', 'does', 'did', 'get', 'got', 'make', 'like', 'know', 'want', 'need', 'ever',
  'really', 'just', 'very', 'so', 'much', 'more', 'most', 'some', 'any', 'all', 'every',
  'great', 'best', 'good', 'big', 'new', 'top', 'simple', 'quick', 'easy', 'fast', 'perfect',
  'myths', 'myth', 'tips', 'tip', 'ways', 'facts', 'fact', 'secrets', 'mistakes', 'things',
  'that', 'this', 'these', 'those', 'there', 'here', 'them', 'they', 'have', 'has', 'had',
  'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
]);

function normalizeToken(token: string): string {
  return token.replace(/[^a-zA-Z0-9'-]/g, '').toLowerCase();
}

export function extractKeywords(idea: string): string[] {
  const tokens = idea
    .split(/\s+/)
    .map(normalizeToken)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of tokens) {
    if (!seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out.slice(0, 5);
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length]!;
}

// ---------------------------------------------------------------------------
// Tone-tinted sentence banks. Interpolated with {topic} / {benefit} slots.
// ---------------------------------------------------------------------------

const HOOKS: Record<Tone, string[]> = {
  energetic: [
    'Stop scrolling — everything you think you know about {topic} is wrong.',
    'This one insight about {topic} will save you months of guesswork.',
    'Nobody tells you this about {topic} — and it changes everything.',
    'Wait for it. The {topic} secret that actually works.',
  ],
  calm: [
    'Before you overthink {topic}, here is the calm, simple version.',
    'There is a quieter way to approach {topic}. Let me show you.',
    'Most people overcomplicate {topic}. It does not need to be hard.',
  ],
  educational: [
    'Here is the real breakdown of {topic} — the part everyone gets wrong.',
    'If you only learn one thing about {topic}, make it this.',
    'Let\u2019s clear up the confusion around {topic} once and for all.',
  ],
  inspirational: [
    'What if {topic} was the turning point you\u2019ve been waiting for?',
    'Every expert started at zero — here is how {topic} begins.',
    'The version of you that masters {topic} is one habit away.',
  ],
  humorous: [
    'Me: \u201cI\u2019ll take {topic} seriously today.\u201d Also me: \u201cWait, I have no idea what I\u2019m doing.\u201d',
    'Nobody prepares you for the {topic} plot twist you\u2019re about to see.',
    'Everyone thinks {topic} is complicated. That\u2019s because everyone is wrong.',
  ],
  dramatic: [
    'The truth about {topic} is hiding in plain sight — and it\u2019s bigger than you think.',
    'This changed everything I believed about {topic}. Here\u2019s the full story.',
    'There is a moment in {topic} that most people never reach.',
  ],
  professional: [
    'A practical, no-hype take on {topic} — based on how it actually works.',
    'Here is the framework professionals use for {topic}.',
    'The professional approach to {topic} looks nothing like the hype.',
  ],
};

const INSIGHTS: Record<Tone, string[]> = {
  energetic: [
    'The fastest win on {topic} is hiding in the part everyone skips.',
    'Flip your approach: start with the outcome, not the process.',
    'Here\u2019s the move that separates beginners from people who nail {topic}.',
  ],
  calm: [
    'Begin with the smallest version of {topic} that still counts.',
    'The gentle rule: progress over perfection, every single day.',
    'Simplify until {topic} feels obvious — then it becomes easy to sustain.',
  ],
  educational: [
    'The key concept is simpler than it sounds: focus on the mechanism, not the hype.',
    'Research shows consistent practice beats intensity every time.',
    'Break {topic} into three parts: input, process, and result.',
  ],
  inspirational: [
    'Progress on {topic} is built on small choices repeated daily.',
    'Every expert on {topic} was once a complete beginner.',
    'Your only competition in {topic} is who you were yesterday.',
  ],
  humorous: [
    'Plot twist: the \u201csecret\u201d to {topic} is embarrassingly simple.',
    'Future you will thank present you for finally starting {topic}.',
    'Warning: once you get {topic} right, there\u2019s no going back to doing it wrong.',
  ],
  dramatic: [
    'This is the moment everything changes — the shift no one sees coming.',
    'The difference between stuck and unstuck on {topic} is one decision.',
    'When it finally clicks, {topic} feels like it was obvious all along.',
  ],
  professional: [
    'Treat {topic} as a system: measure it, refine it, and review it weekly.',
    'The professional edge on {topic} comes from consistency, not talent.',
    'Automate the boring parts of {topic} and focus energy on the high-leverage work.',
  ],
};

const CTAS: Record<Tone, string[]> = {
  energetic: [
    'Follow for the {topic} shortcuts nobody shares twice.',
    'Drop a follow — your future self will thank you.',
    'Save this and start today.',
  ],
  calm: [
    'Follow along for simple, sustainable {topic} guidance.',
    'Save this for the days you need a gentle reminder.',
    'Come back tomorrow for the next step.',
  ],
  educational: [
    'Follow for more breakdowns like this one.',
    'Share this with someone who needs the clarity.',
    'Save this guide — you\u2019ll want it later.',
  ],
  inspirational: [
    'Follow, and let\u2019s build {topic} together.',
    'Share this with someone about to start their journey.',
    'Save this. Your future self will thank you.',
  ],
  humorous: [
    'Follow for more \u201chow is this not common knowledge\u201d energy.',
    'Share this before the algorithm hides it forever.',
    'Follow — I promise the next one is even weirder.',
  ],
  dramatic: [
    'Follow, because the story is only half told.',
    'The next part changes everything — follow so you don\u2019t miss it.',
    'Save this before it\u2019s gone.',
  ],
  professional: [
    'Follow for practical, no-hype {topic} advice.',
    'Share this with a colleague who needs the framework.',
    'Subscribe for a weekly deep dive.',
  ],
};

const TITLES: Record<Tone, string[]> = {
  energetic: ['The {topic} Secret Nobody Tells You', 'Stop Doing {topic} Wrong'],
  calm: ['A Calm, Simple Guide to {topic}', 'Why {topic} Is Easier Than You Think'],
  educational: ['{topic} Explained in 60 Seconds', 'The Real Science of {topic}'],
  inspirational: ['How to Finally Master {topic}', 'Your {topic} Journey Starts Here'],
  humorous: ['{topic}, But Make It Make Sense', 'The {topic} Loophole Everyone Misses'],
  dramatic: ['The Truth About {topic}', 'What Nobody Says About {topic}'],
  professional: ['The Professional\u2019s Guide to {topic}', '{topic}: A Practical Framework'],
};

function titleCase(phrase: string): string {
  return phrase
    .split(' ')
    .map((w) => (w.length > 0 ? w[0]!.toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function topicPhrase(idea: string): string {
  const cleaned = idea.replace(/\s+/g, ' ').trim().replace(/[.?!]+$/, '');
  const keywords = extractKeywords(idea);
  if (keywords.length === 0) return cleaned.toLowerCase();
  if (cleaned.toLowerCase().includes(keywords[0]!)) return cleaned.toLowerCase();
  return cleaned.toLowerCase();
}

// Full-width top border characters are not used; keep ASCII safe.
export function generateOfflineScript(req: GenerationRequest, template: Template): GeneratedScript {
  const seed = hashString(req.idea + req.tone + template.id);
  const topic = topicPhrase(req.idea);
  const keyword = extractKeywords(req.idea)[0] ?? topic;

  const hook = pick(HOOKS[req.tone] ?? HOOKS.educational!, seed).replaceAll('{topic}', topic);
  const beatCount = template.beats.length;

  const beats: ScriptBeat[] = template.beats.map((beat, i) => {
    const insight = pick(INSIGHTS[req.tone] ?? INSIGHTS.educational!, seed + i * 7).replaceAll('{topic}', topic);
    const narration = i === 0 ? hook : insight;
    return {
      id: `beat_${i + 1}`,
      kind: beat.kind,
      sceneTitle: beat.label,
      narration,
      visualHint: `Stock visuals related to ${keyword}`,
      keywords: [keyword, ...extractKeywords(req.idea).filter((k) => k !== keyword)].slice(0, 4),
      duration: estimateDuration(narration.split(/\s+/).length),
    };
  });

  const cta = pick(CTAS[req.tone] ?? CTAS.educational!, seed + 31).replaceAll('{topic}', topic);
  const ctaBeat: ScriptBeat = {
    id: `beat_cta`,
    kind: 'cta',
    sceneTitle: 'Follow',
    narration: cta,
    visualHint: 'A confident close, direct to camera or branded end card',
    keywords: ['follow', 'save', keyword],
    duration: estimateDuration(cta.split(/\s+/).length),
  };
  beats.push(ctaBeat);

  const distributed = distributeDurations(beats, req.targetLength);

  const totalWords = beats.reduce((a, b) => a + b.narration.split(/\s+/).length, 0);
  const hashtagBase = extractKeywords(req.idea);
  const suggestedHashtags = [
    ...hashtagBase,
    ...(hashtagBase.length ? [`#${hashtagBase[0]}tips`, '#learnontiktok', '#didyouknow'] : ['#learnontiktok', '#didyouknow']),
  ].slice(0, 8);

  return {
    idea: req.idea,
    title: truncateToWords(
      pick(TITLES[req.tone] ?? TITLES.educational!, seed + 13).replaceAll('{topic}', titleCase(topic)),
      12,
    ),
    hook,
    beats: distributed,
    cta,
    totalDuration: distributed.reduce((a, b) => a + b.duration, 0),
    suggestedHashtags,
    suggestedDescription: `${req.idea} — watch this ${req.platform} short for a quick breakdown. ${suggestedHashtags.join(' ')}`,
    tone: req.tone,
    platform: req.platform,
    targetLength: req.targetLength,
  };
}

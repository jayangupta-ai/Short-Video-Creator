import type { GeneratedScript, GenerationRequest, GenerationResult, VideoConfig } from '@shortcraft/shared';
import { DEFAULT_STYLE_ID, buildStoryboard, getTemplate } from '@shortcraft/shared';
import type { AIProvider } from './provider.js';
import { generateOfflineScript } from './offline/script.js';
import { extractJsonObject, validateScript } from './parse.js';
import { scriptSystemPrompt, refineSystemPrompt } from './prompts.js';

export interface AIGenerationServiceOptions {
  provider: AIProvider;
  videoConfig: VideoConfig;
}

export interface GenerationOutcome extends GenerationResult {
  warnings?: string[];
}

export class AIGenerationService {
  constructor(private options: AIGenerationServiceOptions) {}

  get isOnline(): boolean {
    return this.options.provider.isConfigured();
  }

  get providerLabel(): string {
    return this.options.provider.label;
  }

  async generate(request: GenerationRequest): Promise<GenerationOutcome> {
    const template = getTemplate(request.templateId);
    const styleId = request.styleId ?? DEFAULT_STYLE_ID;

    if (this.isOnline) {
      try {
        const script = await this.generateWithLLM(request, template.id);
        const scenes = buildStoryboard(script, { styleId, config: this.options.videoConfig });
        return { script, scenes, styleId, source: 'ai' };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown LLM error';
        const script = generateOfflineScript(request, template);
        const scenes = buildStoryboard(script, { styleId, config: this.options.videoConfig });
        return {
          script,
          scenes,
          styleId,
          source: 'offline',
          warnings: [`The AI provider failed (${message}). Generated with the built-in engine instead.`],
        };
      }
    }

    const script = generateOfflineScript(request, template);
    const scenes = buildStoryboard(script, { styleId, config: this.options.videoConfig });
    return { script, scenes, styleId, source: 'offline' };
  }

  async refine(script: GeneratedScript, instructions: string): Promise<GeneratedScript> {
    if (!this.isOnline) {
      return this.offlineRefine(script, instructions);
    }
    try {
      const system = refineSystemPrompt();
      const payload = { ...script, beats: script.beats.map((b) => ({ ...b })) };
      const user = [
        `Refine this script. User request: "${instructions}"`,
        `Keep the exact JSON shape. Use the same beats array length.`,
        `Current script:`,
        JSON.stringify(payload, null, 2),
      ].join('\n');

      const raw = await this.options.provider.chat(
        [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        { json: true, temperature: 0.6 },
      );
      const parsed = extractJsonObject(raw);
      const validated = validateScript(parsed);
      if (validated) return validated;
      return this.offlineRefine(script, instructions);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown error';
      throw new Error(`Refinement failed: ${message}`);
    }
  }

  // Best-effort deterministic refinement when no LLM is available.
  private offlineRefine(script: GeneratedScript, instructions: string): GeneratedScript {
    const lowered = instructions.toLowerCase();
    const clone: GeneratedScript = JSON.parse(JSON.stringify(script)) as GeneratedScript;

    if (/(shorter|shorten|trim|cut|concise|tighter)/.test(lowered)) {
      clone.beats = clone.beats.map((b) => {
        const words = b.narration.split(/\s+/);
        const reduced = words.slice(0, Math.max(6, Math.ceil(words.length * 0.6)));
        const text = reduced.join(' ');
        return { ...b, narration: text.endsWith('.') ? text : `${text}.` };
      });
      clone.hook = clone.hook.split(/\s+/).slice(0, 14).join(' ') + '.';
    } else if (/(longer|expand|more detail|extend|add more)/.test(lowered)) {
      clone.beats = clone.beats.map((b) => {
        const words = b.narration.split(/\s+/);
        const extra = ` ${b.visualHint.toLowerCase()}.`;
        return { ...b, narration: b.narration.replace(/[.\s]+$/, '') + extra };
      });
    } else if (/(energetic|exciting|punchy|hype)/.test(lowered)) {
      clone.beats = clone.beats.map((b) => ({
        ...b,
        narration: b.narration.replace(/\./g, '!').replace(/[!]+$/, '!'),
      }));
    } else if (/(calm|softer|gentle|serious|professional)/.test(lowered)) {
      clone.beats = clone.beats.map((b) => ({
        ...b,
        narration: b.narration.replace(/!/g, '.'),
      }));
    } else if (/(hook)/.test(lowered)) {
      clone.hook = `Stop scrolling — ${clone.hook.toLowerCase().replace(/[.!]+$/, '')}.`;
      if (clone.beats[0]) clone.beats[0] = { ...clone.beats[0], narration: clone.hook };
    }

    clone.totalDuration = clone.beats.reduce((a, b) => a + b.duration, 0);
    return clone;
  }

  private async generateWithLLM(request: GenerationRequest, templateId: string): Promise<GeneratedScript> {
    const template = getTemplate(templateId);
    const system = scriptSystemPrompt(request, template);
    const user = [
      `Idea/topic: "${request.idea}"`,
      `Generate the script JSON now.`,
    ].join('\n');

    const raw = await this.options.provider.chat(
      [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      { json: true, temperature: 0.8 },
    );

    const parsed = extractJsonObject(raw);
    const validated = validateScript(parsed);
    if (!validated) {
      throw new Error('The model returned an invalid script structure');
    }
    return validated;
  }
}

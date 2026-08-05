import type { GeneratedScript, Project, VideoConfig } from '@shortcraft/shared';
import { ASPECT_SIZES, DEFAULT_STYLE_ID, buildStoryboard, getStylePreset } from '@shortcraft/shared';
import { getTemplate, uid } from '@shortcraft/shared';
import { generateOfflineScript } from '../ai/offline/script.js';
import type { JsonStore } from '../db/store.js';
import type { AIGenerationService } from '../ai/generate.js';

export interface CreateProjectInput {
  title?: string;
  idea: string;
  platform: 'tiktok' | 'shorts' | 'reels' | 'x' | 'youtube';
  tone: 'energetic' | 'calm' | 'educational' | 'inspirational' | 'humorous' | 'dramatic' | 'professional';
  targetLength: number;
  templateId?: string;
  styleId?: string;
}

export class ProjectService {
  constructor(
    private store: JsonStore<Project>,
    private generation: AIGenerationService,
  ) {}

  async create(input: CreateProjectInput): Promise<Project> {
    const videoConfig: VideoConfig = { ...ASPECT_SIZES['9:16'], fps: 30, aspect: '9:16' };
    const styleId = input.styleId ?? DEFAULT_STYLE_ID;
    const now = new Date().toISOString();

    const outcome = await this.generation.generate({
      idea: input.idea,
      platform: input.platform,
      tone: input.tone,
      targetLength: input.targetLength,
      templateId: input.templateId,
      styleId,
    });

    const project: Project = {
      id: uid('project'),
      title: input.title || outcome.script.title,
      idea: input.idea,
      status: 'ready',
      createdAt: now,
      updatedAt: now,
      videoConfig,
      styleId,
      script: outcome.script,
      scenes: outcome.scenes,
    };
    await this.store.upsert(project);
    return project;
  }

  async list(): Promise<Project[]> {
    return this.store.all();
  }

  async get(id: string): Promise<Project | undefined> {
    return this.store.get(id);
  }

  async update(id: string, patch: Partial<Project>): Promise<Project | undefined> {
    const current = await this.store.get(id);
    if (!current) return undefined;
    const updated: Project = {
      ...current,
      ...patch,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: new Date().toISOString(),
    };
    await this.store.upsert(updated);
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    return this.store.remove(id);
  }

  async regenerate(id: string, input: Omit<CreateProjectInput, 'title'>): Promise<Project | undefined> {
    const current = await this.store.get(id);
    if (!current) return undefined;

    const outcome = await this.generation.generate({
      idea: input.idea || current.idea,
      platform: input.platform,
      tone: input.tone,
      targetLength: input.targetLength,
      templateId: input.templateId,
      styleId: input.styleId ?? current.styleId,
    });

    const updated: Project = {
      ...current,
      idea: input.idea || current.idea,
      styleId: outcome.styleId,
      script: outcome.script,
      scenes: outcome.scenes,
      status: 'ready',
      updatedAt: new Date().toISOString(),
    };
    await this.store.upsert(updated);
    return updated;
  }

  async refine(id: string, instructions: string): Promise<Project | undefined> {
    const current = await this.store.get(id);
    if (!current) return undefined;

    const script = await this.generation.refine(current.script, instructions);
    const scenes = buildStoryboard(script, { styleId: current.styleId, config: current.videoConfig });

    const updated: Project = {
      ...current,
      script,
      scenes,
      updatedAt: new Date().toISOString(),
    };
    await this.store.upsert(updated);
    return updated;
  }

  async rebuildStoryboard(id: string): Promise<Project | undefined> {
    const current = await this.store.get(id);
    if (!current) return undefined;
    const scenes = buildStoryboard(current.script, { styleId: current.styleId, config: current.videoConfig });
    const updated: Project = { ...current, scenes, updatedAt: new Date().toISOString() };
    await this.store.upsert(updated);
    return updated;
  }
}

export function offlineScriptPreview(input: CreateProjectInput) {
  const template = getTemplate(input.templateId);
  const styleId = input.styleId ?? DEFAULT_STYLE_ID;
  const script = generateOfflineScript(
    {
      idea: input.idea,
      platform: input.platform,
      tone: input.tone,
      targetLength: input.targetLength,
      templateId: input.templateId,
    },
    template,
  );
  const config: VideoConfig = { ...ASPECT_SIZES['9:16'], fps: 30, aspect: '9:16' };
  const scenes = buildStoryboard(script, { styleId, config });
  return { script, scenes, styleId, source: 'offline' as const, style: getStylePreset(styleId) };
}

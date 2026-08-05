import { Router } from 'express';
import type { AIGenerationService } from '../ai/generate.js';
import { ProjectService } from '../services/projectService.js';
import { STYLE_PRESETS, TEMPLATES } from '@shortcraft/shared';
import { CreateProjectRequestSchema, GenerationRequestSchema, RefineRequestSchema } from '@shortcraft/shared';

export function createApiRouter(projectService: ProjectService, generation: AIGenerationService, version: string): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true, ts: new Date().toISOString() });
  });

  router.get('/status', (_req, res) => {
    res.json({
      provider: generation.isOnline ? 'configured' : 'offline',
      providerLabel: generation.providerLabel,
      offline: !generation.isOnline,
      version,
    });
  });

  router.get('/templates', (_req, res) => {
    res.json(TEMPLATES);
  });

  router.get('/styles', (_req, res) => {
    res.json(STYLE_PRESETS);
  });

  // Dry-run generation (does not persist).
  router.post('/ai/generate', async (req, res, next) => {
    try {
      const parsed = GenerationRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() });
      }
      const outcome = await generation.generate(parsed.data);
      res.json(outcome);
    } catch (err) {
      next(err);
    }
  });

  router.get('/projects', async (_req, res, next) => {
    try {
      const projects = await projectService.list();
      const summaries = projects
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((p) => ({
          id: p.id,
          title: p.title,
          idea: p.idea,
          status: p.status,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
          styleId: p.styleId,
          durationSeconds: p.scenes.reduce((a, s) => a + s.duration, 0),
          sceneCount: p.scenes.length,
        }));
      res.json(summaries);
    } catch (err) {
      next(err);
    }
  });

  router.post('/projects', async (req, res, next) => {
    try {
      const parsed = CreateProjectRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() });
      }
      const project = await projectService.create(parsed.data);
      res.status(201).json(project);
    } catch (err) {
      next(err);
    }
  });

  router.get('/projects/:id', async (req, res, next) => {
    try {
      const project = await projectService.get(req.params.id);
      if (!project) return res.status(404).json({ error: 'Project not found' });
      res.json(project);
    } catch (err) {
      next(err);
    }
  });

  router.patch('/projects/:id', async (req, res, next) => {
    try {
      const project = await projectService.update(req.params.id, req.body ?? {});
      if (!project) return res.status(404).json({ error: 'Project not found' });
      res.json(project);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/projects/:id', async (req, res, next) => {
    try {
      const removed = await projectService.remove(req.params.id);
      if (!removed) return res.status(404).json({ error: 'Project not found' });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  router.post('/projects/:id/regenerate', async (req, res, next) => {
    try {
      const parsed = GenerationRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() });
      }
      const project = await projectService.regenerate(req.params.id, parsed.data);
      if (!project) return res.status(404).json({ error: 'Project not found' });
      res.json(project);
    } catch (err) {
      next(err);
    }
  });

  router.post('/projects/:id/refine', async (req, res, next) => {
    try {
      const parsed = RefineRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() });
      }
      const project = await projectService.refine(req.params.id, parsed.data.instructions);
      if (!project) return res.status(404).json({ error: 'Project not found' });
      res.json(project);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

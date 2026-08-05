import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './config.js';
import { JsonStore } from './db/store.js';
import { OpenAICompatibleProvider } from './ai/provider.js';
import { AIGenerationService } from './ai/generate.js';
import { ProjectService } from './services/projectService.js';
import { createApiRouter } from './routes/api.js';
import type { Project } from '@shortcraft/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main(): Promise<void> {
  const config = loadConfig();
  const store = new JsonStore<Project>(path.join(config.dataDir, 'projects.json'));

  const provider = new OpenAICompatibleProvider({
    baseUrl: config.ai.baseUrl ?? '',
    model: config.ai.model ?? '',
    apiKey: config.ai.apiKey ?? '',
    timeoutMs: config.ai.timeoutMs,
  });

  const generation = new AIGenerationService({
    provider,
    videoConfig: { width: 1080, height: 1920, fps: 30, aspect: '9:16' },
  });

  const projectService = new ProjectService(store, generation);

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '100mb' }));

  app.use('/api', createApiRouter(projectService, generation, config.version));

  // Serve the built web app in production.
  const webDist = path.resolve(__dirname, '../../web/dist');
  if (fs.existsSync(webDist)) {
    app.use(express.static(webDist));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(webDist, 'index.html')));
  }

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  // Centralized error handler.
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[api:error]', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  });

  app.listen(config.port, config.host, () => {
    console.log(`[shortcraft:server] listening on http://${config.host}:${config.port}`);
    console.log(`[shortcraft:server] AI provider: ${generation.isOnline ? generation.providerLabel : 'offline (built-in engine)'}`);
    console.log(`[shortcraft:server] data dir: ${config.dataDir}`);
  });
}

main().catch((err) => {
  console.error('[shortcraft:server] fatal startup error', err);
  process.exit(1);
});

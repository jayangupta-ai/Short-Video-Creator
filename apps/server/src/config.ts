import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface AppConfig {
  port: number;
  host: string;
  dataDir: string;
  version: string;
  ai: {
    offline: boolean;
    provider: 'openai-compatible';
    baseUrl: string | null;
    model: string | null;
    apiKey: string | null;
    timeoutMs: number;
  };
}

function readBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const port = Number(env.PORT ?? 4000);
  const dataDir = env.DATA_DIR ?? path.resolve(__dirname, '../../data');

  const apiKey = env.USER_LLM_API_KEY ?? env.OPENAI_API_KEY ?? null;
  const baseUrl = env.USER_LLM_BASE_URL ?? null;
  const model = env.USER_LLM_MODEL ?? null;

  const hasProvider = Boolean(apiKey && baseUrl && model);
  const offlineForced = readBool(env.AI_OFFLINE, false);

  return {
    port,
    host: env.HOST ?? '0.0.0.0',
    dataDir,
    version: env.npm_package_version ?? '0.1.0',
    ai: {
      offline: offlineForced || !hasProvider,
      provider: 'openai-compatible',
      baseUrl,
      model,
      apiKey,
      timeoutMs: Number(env.USER_LLM_TIMEOUT_MS ?? 60_000),
    },
  };
}

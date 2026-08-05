import type {
  CreateProjectRequest,
  GenerationRequest,
  GenerationResult,
  Project,
  RefineRequest,
  StylePreset,
  SystemStatus,
  Template,
} from '@shortcraft/shared';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (response.status === 204) return undefined as T;

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    /* no body */
  }

  if (!response.ok) {
    const message = (body as { error?: string })?.error ?? `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }
  return body as T;
}

export const api = {
  status: () => request<SystemStatus>('/status'),
  templates: () => request<Template[]>('/templates'),
  styles: () => request<StylePreset[]>('/styles'),

  generate: (req: GenerationRequest) =>
    request<GenerationResult>('/ai/generate', { method: 'POST', body: JSON.stringify(req) }),

  listProjects: () => request<Project[]>('/projects'),
  getProject: (id: string) => request<Project>(`/projects/${id}`),
  createProject: (req: CreateProjectRequest) =>
    request<Project>('/projects', { method: 'POST', body: JSON.stringify(req) }),
  updateProject: (id: string, patch: Partial<Project>) =>
    request<Project>(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteProject: (id: string) => request<void>(`/projects/${id}`, { method: 'DELETE' }),

  regenerate: (id: string, req: GenerationRequest) =>
    request<Project>(`/projects/${id}/regenerate`, { method: 'POST', body: JSON.stringify(req) }),
  refine: (id: string, req: RefineRequest) =>
    request<Project>(`/projects/${id}/refine`, { method: 'POST', body: JSON.stringify(req) }),
};

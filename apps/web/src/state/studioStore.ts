import { create } from 'zustand';
import {
  buildStoryboard,
  getStylePreset,
  syncStoryboardToScript,
  uid,
  type GeneratedScript,
  type Project,
  type Scene,
  type StylePreset,
  type SystemStatus,
} from '@shortcraft/shared';
import { api } from '../api/client';

export type SidebarTab = 'script' | 'scenes';

interface StudioState {
  projects: Project[];
  current: Project | null;
  systemStatus: SystemStatus | null;
  styles: StylePreset[];
  loading: boolean;
  busy: boolean;
  error: string | null;

  selectedSceneIndex: number;
  selectedLayerId: string | null;
  sidebarTab: SidebarTab;

  currentTime: number;
  playing: boolean;

  loadStatus: () => Promise<void>;
  loadStyles: () => Promise<void>;
  listProjects: () => Promise<void>;
  loadProject: (id: string) => Promise<void>;
  createProject: (input: Parameters<typeof api.createProject>[0]) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  persist: () => Promise<void>;

  regenerate: (input: Parameters<typeof api.regenerate>[1]) => Promise<void>;
  refine: (instructions: string) => Promise<void>;

  patchProject: (patch: Partial<Project>) => void;
  updateScript: (script: GeneratedScript, opts?: { rebuild?: boolean }) => void;
  setStyleId: (styleId: string) => void;

  selectScene: (index: number) => void;
  selectLayer: (id: string | null) => void;
  setSidebarTab: (tab: SidebarTab) => void;

  updateScene: (index: number, patch: Partial<Scene>) => void;
  updateLayer: (sceneIndex: number, layerId: string, patch: Partial<Scene['layers'][number]>) => void;
  addScene: (afterIndex?: number) => void;
  removeScene: (index: number) => void;
  duplicateScene: (index: number) => void;

  setPlaying: (playing: boolean) => void;
  setCurrentTime: (time: number) => void;
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;
let dirty: Project | null = null;

async function flushPersist(get: () => StudioState, set: (p: Partial<StudioState>) => void): Promise<void> {
  if (persistTimer) clearTimeout(persistTimer);
  const target = dirty;
  if (!target) return;
  set({ busy: true });
  try {
    const saved = await api.updateProject(target.id, target);
    set({
      current: saved,
      projects: (get().projects ?? []).map((p) => (p.id === saved.id ? saved : p)),
      busy: false,
      error: null,
    });
  } catch (err) {
    set({ busy: false, error: err instanceof Error ? err.message : 'Failed to save project' });
  } finally {
    dirty = null;
  }
}

export const useStudio = create<StudioState>((set, get) => ({
  projects: [],
  current: null,
  systemStatus: null,
  styles: [],
  loading: false,
  busy: false,
  error: null,

  selectedSceneIndex: 0,
  selectedLayerId: null,
  sidebarTab: 'script',
  currentTime: 0,
  playing: false,

  loadStatus: async () => {
    try {
      const systemStatus = await api.status();
      set({ systemStatus });
    } catch {
      set({ systemStatus: null });
    }
  },

  loadStyles: async () => {
    try {
      const styles = await api.styles();
      set({ styles });
    } catch {
      /* styles fall back to static defaults in consumers */
    }
  },

  listProjects: async () => {
    set({ loading: true, error: null });
    try {
      const projects = await api.listProjects();
      set({ projects, loading: false });
    } catch (err) {
      set({ loading: false, error: err instanceof Error ? err.message : 'Failed to load projects' });
    }
  },

  loadProject: async (id) => {
    set({ loading: true, error: null });
    try {
      const current = await api.getProject(id);
      set({ current, loading: false, selectedSceneIndex: 0, selectedLayerId: null });
    } catch (err) {
      set({ loading: false, error: err instanceof Error ? err.message : 'Failed to load project' });
    }
  },

  createProject: async (input) => {
    set({ busy: true, error: null });
    try {
      const project = await api.createProject(input);
      set((s) => ({ projects: [project, ...s.projects], busy: false, current: project }));
      return project;
    } catch (err) {
      set({ busy: false, error: err instanceof Error ? err.message : 'Failed to create project' });
      throw err;
    }
  },

  deleteProject: async (id) => {
    await api.deleteProject(id);
    set((s) => ({ projects: s.projects.filter((p) => p.id !== id) }));
  },

  persist: () => flushPersist(get, set),

  regenerate: async (input) => {
    const { current } = get();
    if (!current) return;
    set({ busy: true, error: null });
    try {
      const project = await api.regenerate(current.id, input);
      set((s) => ({
        current: project,
        projects: s.projects.map((p) => (p.id === project.id ? project : p)),
        selectedSceneIndex: 0,
        selectedLayerId: null,
        busy: false,
      }));
    } catch (err) {
      set({ busy: false, error: err instanceof Error ? err.message : 'Regeneration failed' });
    }
  },

  refine: async (instructions) => {
    const { current } = get();
    if (!current) return;
    set({ busy: true, error: null });
    try {
      const project = await api.refine(current.id, { instructions, scope: 'script' });
      set((s) => ({
        current: project,
        projects: s.projects.map((p) => (p.id === project.id ? project : p)),
        busy: false,
      }));
    } catch (err) {
      set({ busy: false, error: err instanceof Error ? err.message : 'Refinement failed' });
    }
  },

  patchProject: (patch) => {
    const { current } = get();
    if (!current) return;
    const updated = { ...current, ...patch, updatedAt: new Date().toISOString() };
    dirty = updated;
    set({ current: updated });
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => void flushPersist(get, set), 600);
  },

  updateScript: (script, opts) => {
    const { current } = get();
    if (!current) return;
    const updated = { ...current, script, updatedAt: new Date().toISOString() };
    if (opts?.rebuild) {
      updated.scenes = buildStoryboard(script, { styleId: current.styleId, config: current.videoConfig });
    } else {
      updated.scenes = syncStoryboardToScript(current.scenes, script);
    }
    dirty = updated;
    set({ current: updated });
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => void flushPersist(get, set), 600);
  },

  setStyleId: (styleId) => {
    const { current } = get();
    if (!current || current.styleId === styleId) return;
    const scenes = buildStoryboard(current.script, { styleId, config: current.videoConfig });
    const updated = { ...current, styleId, scenes, updatedAt: new Date().toISOString() };
    dirty = updated;
    set({ current: updated });
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => void flushPersist(get, set), 600);
  },

  selectScene: (index) =>
    set((s) => {
      if (!s.current) return s;
      const clamped = Math.min(Math.max(0, index), s.current.scenes.length - 1);
      return { selectedSceneIndex: clamped, selectedLayerId: null };
    }),

  selectLayer: (id) => set({ selectedLayerId: id }),

  setSidebarTab: (tab) => set({ sidebarTab: tab }),

  updateScene: (index, patch) => {
    const { current } = get();
    if (!current) return;
    const scenes = current.scenes.map((scene, i) => (i === index ? { ...scene, ...patch } : scene));
    patchProjectProxy(get, set, { scenes });
  },

  updateLayer: (sceneIndex, layerId, patch) => {
    const { current } = get();
    if (!current) return;
    const scenes = current.scenes.map((scene, i) => {
      if (i !== sceneIndex) return scene;
      return {
        ...scene,
        layers: scene.layers.map((layer) => (layer.id === layerId ? { ...layer, ...patch } : layer)),
      };
    });
    patchProjectProxy(get, set, { scenes });
  },

  addScene: (afterIndex) => {
    const { current } = get();
    if (!current || current.script.beats.length === 0) return;
    const preset = getStylePreset(current.styleId);
    const index = afterIndex ?? current.scenes.length;
    const templateScene = current.scenes[Math.max(0, index - 1)] ?? current.scenes[0];
    const beatIndex = Math.min(current.script.beats.length - 1, index);
    const beat = current.script.beats[beatIndex] ?? current.script.beats[0]!;
    const scene: Scene = {
      id: uid('scene'),
      title: beat.sceneTitle,
      kind: beat.kind,
      duration: 4,
      narration: beat.narration,
      background: { type: 'gradient', from: preset.backgroundFrom, to: preset.backgroundTo, angle: 135, animated: true },
      layers: [
        {
          id: uid('layer_cap'),
          type: 'caption',
          name: 'Caption',
          visible: true,
          start: 0.25,
          end: 3.6,
          layout: { anchor: 'lower-third', offsetX: 0, offsetY: 0.02 },
          size: { w: 0.9, h: 0.3 },
          rotation: 0,
          opacity: 1,
          animation: {
            enter: { type: 'fade', duration: 0.25, easing: 'easeOut' },
            exit: { type: 'fade', duration: 0.2, easing: 'easeIn' },
            emphasis: 'none',
          },
          props: {
            type: 'caption',
            text: beat.narration,
            visuals: {
              fontFamily: preset.fontFamilyAccent,
              fontSize: 0.085,
              fontWeight: 700,
              color: preset.text,
              align: 'center',
              letterSpacing: -0.5,
              lineHeight: 1.35,
              uppercase: false,
              chip: { color: 'rgba(0,0,0,0.28)', paddingX: 14, paddingY: 10, radius: 14 },
              stroke: undefined,
              shadow: { color: 'rgba(0,0,0,0.35)', blur: 18, offsetX: 0, offsetY: 3 },
            },
            caption: { captionStyle: preset.captionStyle, highlight: { color: preset.captionHighlight } },
          },
        },
      ],
      transition: { type: 'fade', duration: 0.25 },
    };
    const scenes = [...current.scenes];
    scenes.splice(index, 0, scene);
    patchProjectProxy(get, set, { scenes });
    set({ selectedSceneIndex: index, selectedLayerId: null });
  },

  removeScene: (index) => {
    const { current } = get();
    if (!current || current.scenes.length <= 1) return;
    const scenes = current.scenes.filter((_, i) => i !== index);
    patchProjectProxy(get, set, { scenes });
    const next = Math.min(Math.max(0, index - 1), scenes.length - 1);
    set({ selectedSceneIndex: next, selectedLayerId: null });
  },

  duplicateScene: (index) => {
    const { current } = get();
    if (!current) return;
    const src = current.scenes[index];
    if (!src) return;
    const copy: Scene = JSON.parse(JSON.stringify(src)) as Scene;
    copy.id = uid('scene');
    copy.layers = copy.layers.map((l) => ({ ...l, id: uid('layer') }));
    const scenes = [...current.scenes];
    scenes.splice(index + 1, 0, copy);
    patchProjectProxy(get, set, { scenes });
    set({ selectedSceneIndex: index + 1, selectedLayerId: null });
  },

  setPlaying: (playing) => set({ playing }),
  setCurrentTime: (currentTime) => set({ currentTime }),
}));

function patchProjectProxy(get: () => StudioState, set: (p: Partial<StudioState>) => void, patch: Partial<Project>) {
  const current = get().current;
  if (!current) return;
  const updated = { ...current, ...patch, updatedAt: new Date().toISOString() };
  dirty = updated;
  set({ current: updated });
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => void flushPersist(get, set), 600);
}

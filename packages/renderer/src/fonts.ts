import type { StylePreset } from '@shortcraft/shared';

const loaded = new Set<string>();

export async function ensureFonts(families: string[]): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const pending = families.filter((f) => !loaded.has(f));
  if (pending.length === 0) return;
  try {
    await Promise.all(pending.map((f) => document.fonts.load(`600 64px ${f}`).catch(() => undefined)));
    await document.fonts.ready.catch(() => undefined);
  } catch {
    /* fonts are progressive enhancement */
  }
  for (const f of pending) loaded.add(f);
}

export function fontsForPreset(preset: StylePreset): string[] {
  const families = new Set<string>();
  const push = (stack: string) => {
    for (const part of stack.split(',')) {
      const trimmed = part.trim().replace(/^['"]|['"]$/g, '');
      if (trimmed && !trimmed.startsWith('system')) families.add(trimmed);
    }
  };
  push(preset.fontFamily);
  push(preset.fontFamilyAccent);
  return [...families];
}

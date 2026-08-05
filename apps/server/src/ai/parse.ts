import type { ZodSchema } from 'zod';
import { GeneratedScriptSchema } from '@shortcraft/shared';

// Extract a JSON object from a model response that may include prose or
// markdown fences, then validate it against a schema.

export function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    /* fall through to fence extraction */
  }

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced?.[1]) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch {
      /* continue */
    }
  }

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      /* continue */
    }
  }
  return null;
}

export function safeParse<T>(schema: ZodSchema<T>, value: unknown): T | null {
  const result = schema.safeParse(value);
  return result.success ? result.data : null;
}

export function validateScript(value: unknown) {
  return safeParse(GeneratedScriptSchema, value);
}

export function stripPunctuation(text: string): string {
  return text.replace(/[^\w\s'-]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function tokenCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

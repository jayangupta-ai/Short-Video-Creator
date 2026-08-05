import fs from 'node:fs/promises';
import path from 'node:path';

// Minimal JSON-file persistence layer. Kept behind a tiny interface so it can
// be swapped for Postgres/SQLite without touching callers.

interface Storable {
  id: string;
}

export class JsonStore<T extends Storable> {
  private cache = new Map<string, T>();
  private initialized = false;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(private filePath: string) {}

  private async ensureInit(): Promise<void> {
    if (this.initialized) return;
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      const data = JSON.parse(raw) as T[];
      if (Array.isArray(data)) {
        for (const item of data) this.cache.set(item.id, item);
      }
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') {
        throw new Error(`Failed to read store at ${this.filePath}: ${String(err)}`);
      }
    }
    this.initialized = true;
  }

  private persist(): void {
    this.writeQueue = this.writeQueue.then(async () => {
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      const tmp = `${this.filePath}.tmp`;
      await fs.writeFile(tmp, JSON.stringify([...this.cache.values()], null, 2), 'utf-8');
      await fs.rename(tmp, this.filePath);
    });
  }

  async all(): Promise<T[]> {
    await this.ensureInit();
    return [...this.cache.values()];
  }

  async get(id: string): Promise<T | undefined> {
    await this.ensureInit();
    return this.cache.get(id);
  }

  async upsert(record: T): Promise<T> {
    await this.ensureInit();
    this.cache.set(record.id, record);
    await this.persist();
    return record;
  }

  async remove(id: string): Promise<boolean> {
    await this.ensureInit();
    const existed = this.cache.delete(id);
    if (existed) await this.persist();
    return existed;
  }
}

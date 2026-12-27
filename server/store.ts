import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Ticket } from './types.ts';

export interface Data { secret: string; tickets: Ticket[] }

/**
 * One JSON file, written atomically. Enough for a pilot run by a single server process;
 * replace with a database before running more than one.
 */
export class Store {
  data: Data;
  private path?: string;
  /** True once something has changed since loading. */
  dirty = false;

  constructor(path?: string, loaded?: Data) {
    this.path = path;
    if (loaded) {
      this.data = loaded;
      return;
    }
    this.data = path && existsSync(path)
      ? (JSON.parse(readFileSync(path, 'utf8')) as Data)
      : { secret: randomBytes(32).toString('hex'), tickets: [] };
    this.save();
  }

  save(): void {
    this.dirty = true;
    if (!this.path) return;
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(`${this.path}.tmp`, JSON.stringify(this.data));
    renameSync(`${this.path}.tmp`, this.path);
  }
}

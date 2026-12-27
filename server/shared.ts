import { QueueService } from './service.ts';
import { Store, type Data } from './store.ts';
import type { Runner } from './handler.ts';
import type { Config } from './types.ts';

export interface Saved { data: Data; version: string }

/** Somewhere to keep the queue that several server instances can share. */
export interface SharedStorage {
  read(): Promise<Saved | null>;
  /** Writes only if nobody else has since `version`; returns the new version, or null if they have. */
  write(data: Data, version: string | undefined): Promise<string | null>;
}

const ATTEMPTS = 6;

/**
 * Each request loads the queue, does its work and writes it back. If another instance wrote
 * in between, the work is redone on the newer copy. Reads are reused briefly to save storage calls.
 */
export function sharedRunner(
  config: Config, storage: SharedStorage, now: () => Date = () => new Date(), cacheMs = 5000,
): Runner {
  let cache: (Saved & { at: number }) | undefined;

  return async <T>(work: (queue: QueueService) => T, readOnly: boolean): Promise<T> => {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const useCache = readOnly && attempt === 0 && cache !== undefined && Date.now() - cache.at < cacheMs;
      const saved = useCache ? cache! : await storage.read();
      if (!useCache) cache = saved ? { ...saved, at: Date.now() } : undefined;

      // Work on a copy, so a failed write leaves the cache untouched.
      const store = new Store(undefined, saved ? structuredClone(saved.data) : undefined);
      let result: T | undefined;
      let failure: unknown;
      try {
        result = work(new QueueService(config, store, now));
      } catch (error) {
        // A cached copy may be too old to know this ticket; look again before giving up.
        if (useCache) continue;
        failure = error;
      }
      if (store.dirty) {
        const version = await storage.write(store.data, saved?.version);
        if (version === null) {
          cache = undefined;
          continue;
        }
        cache = { data: store.data, version, at: Date.now() };
      }
      if (failure) throw failure;
      return result as T;
    }
    throw new Error('The queue is too busy to save; please try again');
  };
}

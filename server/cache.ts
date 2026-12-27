import { getCache } from '@vercel/functions';
import type { Saved, SharedStorage } from './shared.ts';

const KEY = 'prequeue:queue';
const TTL_SECONDS = 30 * 24 * 60 * 60;

/**
 * The queue in Vercel's runtime cache: free and shared between instances in one region,
 * but the platform may drop it, and two instances writing at the same instant can lose a change.
 * Good enough for a demonstration only; connect a Blob store for durable storage.
 */
export function cacheStorage(cache = getCache()): SharedStorage {
  // One write at a time within this instance, so its version check cannot be overtaken.
  let turn: Promise<unknown> = Promise.resolve();
  const read = async () => ((await cache.get(KEY)) as Saved | null) ?? null;

  return {
    read,
    write(data, version) {
      const result = turn.then(async () => {
        if ((await read())?.version !== version) return null;
        const next = String(Number(version ?? 0) + 1);
        await cache.set(KEY, { data, version: next } satisfies Saved, { ttl: TTL_SECONDS });
        return next;
      });
      turn = result.catch(() => undefined);
      return result;
    },
  };
}

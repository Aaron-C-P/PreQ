import { BlobPreconditionFailedError, get, put } from '@vercel/blob';
import type { SharedStorage } from './shared.ts';
import type { Data } from './store.ts';

const PATH = 'queue/queue.json';

/** The queue as one private file in Vercel Blob, guarded by its ETag. */
export const blobStorage: SharedStorage = {
  async read() {
    const found = await get(PATH, { access: 'private', useCache: false });
    if (!found || found.statusCode !== 200) return null;
    const data = (await new Response(found.stream).json()) as Data;
    return { data, version: found.blob.etag };
  },
  async write(data, version) {
    try {
      const saved = await put(PATH, JSON.stringify(data), {
        access: 'private',
        contentType: 'application/json',
        allowOverwrite: version !== undefined,
        ifMatch: version,
      });
      return saved.etag;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return null;
      // Creating the file for the first time, and another instance got there first.
      if (version === undefined && String(error).includes('already exists')) return null;
      throw error;
    }
  },
};

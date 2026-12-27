import type { IncomingMessage, ServerResponse } from 'node:http';
import forecast from '../public/forecast.json' with { type: 'json' };
import config from '../server/config/branches.json' with { type: 'json' };
import { blobStorage } from '../server/blob.ts';
import { cacheStorage } from '../server/cache.ts';
import { createHandler } from '../server/handler.ts';
import { sharedRunner } from '../server/shared.ts';

// Without a STAFF_KEY setting the site is a public demonstration with a published key.
const DEMO_KEY = 'demo1234';
const staffKey = process.env.STAFF_KEY || DEMO_KEY;

// A connected Blob store is durable; without one the queue lives in the runtime cache.
const hasBlob = Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const storage = hasBlob ? blobStorage : cacheStorage();

// Cached reads are free, so only Blob needs reads reused between polls.
const handle = createHandler(sharedRunner(config, storage, undefined, hasBlob ? 5000 : 0), {
  staffKey,
  demoKey: staffKey === DEMO_KEY ? DEMO_KEY : undefined,
  trustProxy: true,
  forecast,
});

// vercel.json sends every /api/... request here, with the rest of the path in "route".
export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const route = url.searchParams.get('route');
  await handle(req, res, route ? `/api/${route}` : url.pathname);
}

import { timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { QueueError, type QueueService } from './service.ts';
import { publicTicket } from './view.ts';

const MAX_BODY_BYTES = 2048;
const HOUR_MS = 60 * 60 * 1000;
const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
};

export interface Options { staffKey: string; staticDir?: string; joinsPerHour?: number }

async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY_BYTES) throw new QueueError('Request too large', 413);
  }
  try {
    const parsed: unknown = JSON.parse(raw || '{}');
    if (parsed && typeof parsed === 'object') return parsed as Record<string, unknown>;
  } catch {
    // fall through to the error below
  }
  throw new QueueError('Invalid JSON');
}

export function createApp(queue: QueueService, options: Options) {
  const joins = new Map<string, number[]>();
  const limit = options.joinsPerHour ?? 10;

  function checkStaff(req: IncomingMessage): void {
    const given = Buffer.from(String(req.headers['x-staff-key'] ?? ''));
    const wanted = Buffer.from(options.staffKey);
    if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
      throw new QueueError('Wrong staff key', 401);
    }
  }

  function checkRate(req: IncomingMessage): void {
    const who = req.socket.remoteAddress ?? 'unknown';
    const recent = (joins.get(who) ?? []).filter((t) => Date.now() - t < HOUR_MS);
    if (recent.length >= limit) throw new QueueError('Too many tickets from this connection', 429);
    joins.set(who, [...recent, Date.now()]);
  }

  async function route(req: IncomingMessage, path: string): Promise<unknown> {
    const [, , area, a, b] = path.split('/'); // "/api/<area>/<a>/<b>"
    const post = req.method === 'POST';
    const token = String(req.headers['x-ticket-token'] ?? '');

    if (area === 'branches' && !post) return queue.listBranches();
    if (area === 'tickets') {
      if (post && !a) {
        const input = await body(req);
        checkRate(req);
        return queue.join(String(input.branchId), String(input.serviceId), input.priority === true);
      }
      if (!post && a && !b) return queue.view(a, token);
      if (post && b === 'arrive') return queue.arrive(a, token, String((await body(req)).code));
      if (post && b === 'cancel') return queue.cancel(a, token);
    }
    if (area === 'staff') {
      checkStaff(req);
      if (!post && b === 'board') return queue.board(a);
      if (post && b === 'next') return queue.callNext(a, Number((await body(req)).counter));
      if (post && b === 'walkin') {
        const input = await body(req);
        return publicTicket(queue.join(a, String(input.serviceId), input.priority === true, true));
      }
      if (post && (b === 'served' || b === 'missed')) {
        queue.finish(a, b);
        return { ok: true };
      }
    }
    throw new QueueError('Not found', 404);
  }

  async function serveFile(path: string, res: ServerResponse): Promise<void> {
    const root = resolve(options.staticDir!);
    const wanted = resolve(root, `.${path}`);
    const file = wanted.startsWith(root + sep) && extname(wanted) ? wanted : resolve(root, 'index.html');
    const content = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(content);
  }

  return createServer(async (req, res) => {
    try {
      const path = new URL(req.url ?? '/', 'http://localhost').pathname;
      if (!path.startsWith('/api/')) {
        if (!options.staticDir) throw new QueueError('Not found', 404);
        await serveFile(path, res);
        return;
      }
      if (path === '/api/staff/arrivals.csv') {
        checkStaff(req);
        res.writeHead(200, { 'content-type': 'text/csv' }).end(queue.arrivalsCsv());
        return;
      }
      const result = await route(req, path);
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(result));
    } catch (error) {
      const known = error instanceof QueueError;
      if (!known) console.error(error);
      res.writeHead(known ? error.status : 500, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: known ? error.message : 'Something went wrong' }));
    }
  });
}

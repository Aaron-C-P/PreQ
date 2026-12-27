import { readFile } from 'node:fs/promises';
import { createServer, type ServerResponse } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { createHandler, sendError, type Options as HandlerOptions } from './handler.ts';
import { QueueError, type QueueService } from './service.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

export interface Options extends HandlerOptions { staticDir?: string }

/** The self-hosted server: one process, one JSON file, and the built front end. */
export function createApp(queue: QueueService, options: Options) {
  const handle = createHandler(async (work) => work(queue), options);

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
      if (path.startsWith('/api/')) return await handle(req, res, path);
      if (!options.staticDir) throw new QueueError('Not found', 404);
      await serveFile(path, res);
    } catch (error) {
      sendError(res, error);
    }
  });
}

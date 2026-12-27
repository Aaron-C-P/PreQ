import { timingSafeEqual } from 'node:crypto';
import { createAssistant, type Forecast, type Summary } from './assist.ts';
import { jamaicaTime } from './calendar.ts';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { QueueError, type QueueService } from './service.ts';
import { publicTicket } from './view.ts';

const MAX_BODY_BYTES = 2048;
const HOUR_MS = 60 * 60 * 1000;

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

export interface Options {
  staffKey: string;
  joinsPerHour?: number;
  /** Behind a hosting proxy, the visitor's address is in a header rather than on the socket. */
  trustProxy?: boolean;
  /** Set only when the staff key is a public demonstration key. */
  demoKey?: string;
  /** Used by the visit assistant to suggest a quieter day. */
  forecast?: Forecast;
}

/** Runs one piece of queue work against current data, saving whatever it changed. */
export type Runner = <T>(work: (queue: QueueService) => T, readOnly: boolean) => Promise<T>;

export function createHandler(run: Runner, options: Options) {
  const joins = new Map<string, number[]>();
  const questions = new Map<string, number[]>();
  const assist = createAssistant(options.forecast);
  const limit = options.joinsPerHour ?? 10;

  function checkStaff(req: IncomingMessage): void {
    const given = Buffer.from(String(req.headers['x-staff-key'] ?? ''));
    const wanted = Buffer.from(options.staffKey);
    if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
      throw new QueueError('Wrong staff key', 401);
    }
  }

  // Counted per server process, so on serverless hosting this is only a soft limit.
  function checkRate(req: IncomingMessage, seen = joins, most = limit, what = 'tickets'): void {
    const forwarded = options.trustProxy ? String(req.headers['x-real-ip'] ?? '') : '';
    const who = forwarded || (req.socket.remoteAddress ?? 'unknown');
    const recent = (seen.get(who) ?? []).filter((t) => Date.now() - t < HOUR_MS);
    if (recent.length >= most) throw new QueueError(`Too many ${what} from this connection`, 429);
    seen.set(who, [...recent, Date.now()]);
  }

  async function route(req: IncomingMessage, path: string): Promise<unknown> {
    const [, , area, a, b] = path.split('/'); // "/api/<area>/<a>/<b>"
    const post = req.method === 'POST';
    const token = String(req.headers['x-ticket-token'] ?? '');

    if (area === 'hint' && !post) return { demoStaffKey: options.demoKey ?? null };
    if (area === 'branches' && !post) return run((q) => q.listBranches(), true);
    if (area === 'assist' && post) {
      const question = String((await body(req)).question ?? '').trim().slice(0, 300);
      if (!question) throw new QueueError('Ask a question first');
      checkRate(req, questions, 30, 'questions');
      const branches = await run((q) => q.listBranches(), true);
      // On Vercel each request carries a short-lived token for its AI service.
      const token = options.trustProxy ? String(req.headers['x-vercel-oidc-token'] ?? '') : '';
      return assist(question, branches as Summary[], jamaicaTime(new Date()).date, process.env.AI_GATEWAY_API_KEY || token);
    }
    if (area === 'tickets') {
      if (post && !a) {
        const input = await body(req);
        checkRate(req);
        return run((q) => q.join(String(input.branchId), String(input.serviceId), input.priority === true), false);
      }
      if (!post && a && !b) return run((q) => q.view(a, token), true);
      if (post && b === 'arrive') {
        const code = String((await body(req)).code);
        return run((q) => q.arrive(a, token, code), false);
      }
      if (post && b === 'cancel') return run((q) => q.cancel(a, token), false);
    }
    if (area === 'staff') {
      checkStaff(req);
      if (!post && b === 'board') return run((q) => q.board(a), true);
      if (post && b === 'next') {
        const counter = Number((await body(req)).counter);
        return run((q) => q.callNext(a, counter), false);
      }
      if (post && b === 'walkin') {
        const input = await body(req);
        return run((q) => publicTicket(q.join(a, String(input.serviceId), input.priority === true, true)), false);
      }
      if (post && (b === 'served' || b === 'missed')) {
        await run((q) => q.finish(a, b), false);
        return { ok: true };
      }
    }
    throw new QueueError('Not found', 404);
  }

  return async (req: IncomingMessage, res: ServerResponse, path: string): Promise<void> => {
    try {
      if (path === '/api/staff/arrivals.csv') {
        checkStaff(req);
        const csv = await run((q) => q.arrivalsCsv(), true);
        res.writeHead(200, { 'content-type': 'text/csv' }).end(csv);
        return;
      }
      const result = await route(req, path);
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(result));
    } catch (error) {
      sendError(res, error);
    }
  };
}

export function sendError(res: ServerResponse, error: unknown): void {
  const known = error instanceof QueueError;
  if (!known) console.error(error);
  res.writeHead(known ? error.status : 500, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ error: known ? error.message : 'Something went wrong' }));
}

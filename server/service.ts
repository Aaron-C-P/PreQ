import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { jamaicaTime, serviceDate } from './calendar.ts';
import { estimate, pickNext, waitByHour } from './queue.ts';
import type { Store } from './store.ts';
import type { Branch, Config, Ticket } from './types.ts';
import { publicTicket } from './view.ts';

const MAX_WRONG_CODES = 5;

export class QueueError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export class QueueService {
  private config: Config;
  private store: Store;
  private now: () => Date;

  constructor(config: Config, store: Store, now: () => Date = () => new Date()) {
    this.config = config;
    this.store = store;
    this.now = now;
  }

  branch(id: string): Branch {
    const found = this.config.branches.find((b) => b.id === id);
    if (!found) throw new QueueError('Unknown branch', 404);
    return found;
  }

  private dateFor(branch: Branch): string {
    return serviceDate(branch, this.now(), this.config.holidays);
  }

  private tickets(branchId: string, date: string): Ticket[] {
    return this.store.data.tickets.filter((t) => t.branchId === branchId && t.date === date);
  }

  private find(id: string): Ticket {
    const ticket = this.store.data.tickets.find((t) => t.id === id);
    if (!ticket) throw new QueueError('Ticket not found', 404);
    return ticket;
  }

  private own(id: string, token: string): Ticket {
    const ticket = this.find(id);
    if (ticket.token !== token) throw new QueueError('Ticket not found', 404);
    return ticket;
  }

  /** Four digits shown inside the branch, so checking in requires being there. */
  arrivalCode(branchId: string, date: string): string {
    const hash = createHmac('sha256', this.store.data.secret).update(`${branchId}:${date}`).digest();
    return String(hash.readUInt32BE(0) % 10000).padStart(4, '0');
  }

  listBranches() {
    return this.config.branches.map((branch) => {
      const date = this.dateFor(branch);
      const history = this.store.data.tickets.filter((t) => t.branchId === branch.id);
      return {
        ...branch,
        serviceDate: date,
        estimate: estimate(this.tickets(branch.id, date), branch),
        waitByHour: waitByHour(history, (iso) => jamaicaTime(new Date(iso)).hour),
      };
    });
  }

  join(branchId: string, serviceId: string, priority: boolean, walkIn = false): Ticket {
    const branch = this.branch(branchId);
    if (!branch.services.some((s) => s.id === serviceId)) throw new QueueError('Unknown service');
    const date = this.dateFor(branch);
    const today = this.tickets(branchId, date);
    if (today.length >= branch.dailyLimit) throw new QueueError('The queue is full for that day', 409);

    const number = today.length + 1;
    const at = this.now().toISOString();
    const ticket: Ticket = {
      id: randomUUID(),
      token: randomBytes(16).toString('hex'),
      branchId,
      serviceId,
      date,
      number,
      code: `${branch.prefix}-${String(number).padStart(3, '0')}`,
      priority,
      status: walkIn ? 'arrived' : 'queued',
      joinedAt: at,
      arrivedAt: walkIn ? at : undefined,
    };
    this.store.data.tickets.push(ticket);
    this.store.save();
    return ticket;
  }

  view(id: string, token: string) {
    return this.describe(this.own(id, token));
  }

  private describe(ticket: Ticket) {
    const branch = this.branch(ticket.branchId);
    return {
      ...publicTicket(ticket),
      branchName: branch.name,
      serviceName: branch.services.find((s) => s.id === ticket.serviceId)?.name,
      isToday: ticket.date === jamaicaTime(this.now()).date,
      estimate: estimate(this.tickets(ticket.branchId, ticket.date), branch, ticket),
    };
  }

  arrive(id: string, token: string, code: string) {
    const ticket = this.own(id, token);
    if (ticket.status !== 'queued' && ticket.status !== 'missed') {
      throw new QueueError('This ticket cannot be checked in', 409);
    }
    if (ticket.date !== jamaicaTime(this.now()).date) {
      throw new QueueError(`Check-in opens on ${ticket.date}`, 409);
    }
    if ((ticket.wrongCodes ?? 0) >= MAX_WRONG_CODES) {
      throw new QueueError('Too many wrong codes. Please ask at the desk.', 429);
    }
    if (code !== this.arrivalCode(ticket.branchId, ticket.date)) {
      ticket.wrongCodes = (ticket.wrongCodes ?? 0) + 1;
      this.store.save();
      throw new QueueError('That code does not match the one shown in the branch');
    }
    ticket.status = 'arrived';
    ticket.arrivedAt = this.now().toISOString();
    this.store.save();
    return this.describe(ticket);
  }

  cancel(id: string, token: string) {
    const ticket = this.own(id, token);
    if (ticket.status !== 'queued' && ticket.status !== 'arrived') {
      throw new QueueError('This ticket cannot be cancelled', 409);
    }
    ticket.status = 'cancelled';
    this.store.save();
    return this.describe(ticket);
  }

  board(branchId: string) {
    const branch = this.branch(branchId);
    const date = this.dateFor(branch);
    return {
      date,
      arrivalCode: this.arrivalCode(branchId, date),
      tickets: this.tickets(branchId, date).map(publicTicket),
    };
  }

  /** Finishes whoever is at this counter, then calls the next person who has checked in. */
  callNext(branchId: string, counter: number): Ticket | null {
    const branch = this.branch(branchId);
    if (!Number.isInteger(counter) || counter < 1 || counter > branch.counters) {
      throw new QueueError('Unknown counter');
    }
    const today = this.tickets(branchId, this.dateFor(branch));
    const at = this.now().toISOString();
    for (const t of today.filter((t) => t.status === 'serving' && t.counter === counter)) {
      t.status = 'served';
      t.finishedAt = at;
    }
    const next = pickNext(today);
    if (next) Object.assign(next, { status: 'serving', calledAt: at, counter });
    this.store.save();
    return next ?? null;
  }

  finish(id: string, outcome: 'served' | 'missed'): void {
    const ticket = this.find(id);
    if (ticket.status !== 'serving') throw new QueueError('Ticket is not at a counter', 409);
    ticket.status = outcome;
    ticket.finishedAt = this.now().toISOString();
    if (outcome === 'missed') ticket.calledAt = undefined;
    this.store.save();
  }

  /** Daily demand counts with no personal data: the input a forecasting model would need. */
  arrivalsCsv(): string {
    const counts = new Map<string, number>();
    for (const t of this.store.data.tickets) {
      if (!t.arrivedAt) continue;
      const { date, hour } = jamaicaTime(new Date(t.arrivedAt));
      const key = `${date},${hour},${t.branchId},${t.serviceId}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const rows = [...counts].map(([key, n]) => `${key},${n}`).sort();
    return ['date,hour,branch_id,service_id,arrivals', ...rows].join('\n') + '\n';
  }
}

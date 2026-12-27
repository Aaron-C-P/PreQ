import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { createApp } from '../api.ts';
import { QueueService } from '../service.ts';
import { Store } from '../store.ts';
import type { Config } from '../types.ts';

const config = JSON.parse(readFileSync(new URL('../config/branches.json', import.meta.url), 'utf8')) as Config;
const queue = new QueueService(config, new Store(), () => new Date('2027-01-04T15:00:00Z'));
const server = createApp(queue, { staffKey: 'test-key', joinsPerHour: 2 });
let base = '';

before(async () => {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});
after(() => server.close());

const call = (path: string, body?: unknown, headers: Record<string, string> = {}) =>
  fetch(base + path, { method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined, headers });
const staff = { 'x-staff-key': 'test-key' };

test('join, check in, get called and be served over HTTP', async () => {
  const ticket = await (await call('/tickets', { branchId: 'hwt-bank', serviceId: 'teller' })).json();
  const mine = { 'x-ticket-token': ticket.token };
  const board = await (await call('/staff/hwt-bank/board', undefined, staff)).json();
  const arrived = await call(`/tickets/${ticket.id}/arrive`, { code: board.arrivalCode }, mine);
  assert.equal((await arrived.json()).status, 'arrived');
  const next = await (await call('/staff/hwt-bank/next', { counter: 1 }, staff)).json();
  assert.equal(next.id, ticket.id);
  assert.equal((await call(`/staff/${ticket.id}/served`, {}, staff)).status, 200);
  assert.equal((await (await call(`/tickets/${ticket.id}`, undefined, mine)).json()).status, 'served');
});

test('staff routes need the key', async () => {
  assert.equal((await call('/staff/hwt-bank/board')).status, 401);
  assert.equal((await call('/staff/arrivals.csv', undefined, { 'x-staff-key': 'nope' })).status, 401);
});

test('bad input gives a clear error, and joining is rate limited', async () => {
  const bad = await fetch(`${base}/tickets`, { method: 'POST', body: 'not json' });
  assert.equal(bad.status, 400);
  const join = () => call('/tickets', { branchId: 'hwt-bank', serviceId: 'teller' });
  assert.equal((await join()).status, 200);
  assert.equal((await join()).status, 429);
});

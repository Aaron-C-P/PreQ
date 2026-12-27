import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cacheStorage } from '../cache.ts';
import { sharedRunner, type Saved, type SharedStorage } from '../shared.ts';
import type { Config } from '../types.ts';

const config = JSON.parse(readFileSync(new URL('../config/branches.json', import.meta.url), 'utf8')) as Config;
const now = () => new Date('2027-01-04T15:00:00Z');

function memory(): SharedStorage {
  let saved: Saved | null = null;
  let n = 0;
  return {
    async read() {
      return saved && structuredClone(saved);
    },
    async write(data, version) {
      if (saved?.version !== version) return null;
      saved = { data: structuredClone(data), version: String(++n) };
      return saved.version;
    },
  };
}

test('two instances joining at once get different numbers', async () => {
  const storage = memory();
  const one = sharedRunner(config, storage, now);
  const two = sharedRunner(config, storage, now);
  await one((q) => q.board('hwt-bank'), true);
  const [a, b] = await Promise.all([one, two].map((run) => run((q) => q.join('hwt-bank', 'teller', false), false)));
  assert.deepEqual([a.number, b.number].sort(), [1, 2]);
});

test('a ticket made elsewhere is found even while a read is cached', async () => {
  const storage = memory();
  const one = sharedRunner(config, storage, now);
  const two = sharedRunner(config, storage, now);
  await one((q) => q.join('hwt-bank', 'teller', false), false);
  await two((q) => q.board('hwt-bank'), true);
  const ticket = await one((q) => q.join('hwt-bank', 'teller', false), false);
  assert.equal((await two((q) => q.view(ticket.id, ticket.token), true)).number, 2);
});

test('a wrong arrival code is still counted when the request fails', async () => {
  const run = sharedRunner(config, memory(), now);
  const ticket = await run((q) => q.join('hwt-bank', 'teller', false), false);
  const code = await run((q) => q.board('hwt-bank').arrivalCode, true);
  const wrong = code === '0000' ? '0001' : '0000';
  for (let i = 0; i < 5; i++) {
    await assert.rejects(run((q) => q.arrive(ticket.id, ticket.token, wrong), false));
  }
  await assert.rejects(run((q) => q.arrive(ticket.id, ticket.token, code), false), /Too many/);
});

test('the runtime-cache store refuses a write made from an old copy', async () => {
  const kept = new Map<string, unknown>();
  const storage = cacheStorage({
    get: async (key: string) => kept.get(key) ?? null,
    set: async (key: string, value: unknown) => void kept.set(key, value),
  } as unknown as Parameters<typeof cacheStorage>[0]);
  const data = { secret: 's', tickets: [] };
  const first = await storage.write(data, undefined);
  assert.equal(await storage.write(data, undefined), null);
  assert.equal((await storage.read())?.version, first);
});

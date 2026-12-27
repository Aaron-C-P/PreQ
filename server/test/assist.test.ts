import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createAssistant, type Summary } from '../assist.ts';
import { QueueService } from '../service.ts';
import { Store } from '../store.ts';
import type { Config } from '../types.ts';

const config = JSON.parse(readFileSync(new URL('../config/branches.json', import.meta.url), 'utf8')) as Config;
const branches = new QueueService(config, new Store(), () => new Date('2027-01-04T15:00:00Z')).listBranches() as Summary[];
const reply = (content: string) => (async () => Response.json({ choices: [{ message: { content } }] })) as typeof fetch;

test('built-in rules pick the named branch and the right service', async () => {
  const advice = await createAssistant()('I need to replace my card in Montego Bay', branches, '2027-01-04');
  assert.deepEqual([advice.branchId, advice.serviceId, advice.source], ['mobay-bank', 'cs', 'built-in']);
  assert.equal((await createAssistant()('what is the weather', branches, '2027-01-04')).branchId, null);
});

test('a model choice is used only when it exists, and may not add numbers', async () => {
  const good = createAssistant(undefined, reply('{"branchId":"kgn-office","serviceId":"docs","tip":"Come in 2 minutes."}'));
  const advice = await good('forms', branches, '2027-01-04', 'key');
  assert.equal(advice.source, 'ai');
  assert.doesNotMatch(advice.answer, /2 minutes/);
  const invented = createAssistant(undefined, reply('{"branchId":"nowhere","serviceId":"docs"}'));
  assert.equal((await invented('cash a cheque', branches, '2027-01-04', 'key')).source, 'built-in');
});

test('a failing AI service falls back to the rules', async () => {
  const down = createAssistant(undefined, (async () => new Response('', { status: 403 })) as typeof fetch);
  const advice = await down('deposit cash', branches, '2027-01-04', 'key');
  assert.equal(advice.source, 'built-in');
  assert.equal(advice.serviceId, 'teller');
});

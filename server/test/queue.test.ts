import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { serviceDate } from '../calendar.ts';
import { estimate, waitByHour } from '../queue.ts';
import { QueueService } from '../service.ts';
import { Store } from '../store.ts';
import type { Config } from '../types.ts';

const config = JSON.parse(readFileSync(new URL('../config/branches.json', import.meta.url), 'utf8')) as Config;
const bank = config.branches[0];
// 10:00 in Jamaica on Monday 4 January 2027.
const MONDAY = new Date('2027-01-04T15:00:00Z');

function setup(start = MONDAY) {
  let now = start.getTime();
  const queue = new QueueService(config, new Store(), () => new Date(now));
  return {
    queue,
    tick: (minutes: number) => { now += minutes * 60000; },
    join: (priority = false, walkIn = false) => queue.join(bank.id, 'teller', priority, walkIn),
  };
}

test('a ticket taken during opening hours is for today', () => {
  assert.equal(serviceDate(bank, MONDAY, config.holidays), '2027-01-04');
});

test('after closing, weekends and holidays roll to the next open day', () => {
  const at = (iso: string) => serviceDate(bank, new Date(iso), config.holidays);
  assert.equal(at('2027-01-04T19:30:00Z'), '2027-01-05'); // closing time exactly
  assert.equal(at('2027-01-09T15:00:00Z'), '2027-01-11'); // Saturday
  assert.equal(at('2026-12-31T23:00:00Z'), '2027-01-04'); // New Year's Day, then weekend
});

test('the Jamaican date is used, not the UTC date', () => {
  // 03:00 UTC Tuesday is still Monday 22:00 in Jamaica.
  assert.equal(serviceDate(bank, new Date('2027-01-05T03:00:00Z'), config.holidays), '2027-01-05');
});

test('only checked-in customers are called, and early joiners keep their place', () => {
  const { queue, join } = setup();
  const first = join();
  const second = join(false, true);
  assert.equal(queue.callNext(bank.id, 1)?.id, second.id);
  queue.arrive(first.id, first.token, queue.arrivalCode(bank.id, first.date));
  assert.equal(queue.callNext(bank.id, 2)?.id, first.id);
  assert.equal(queue.callNext(bank.id, 3), null);
});

test('priority goes first but cannot starve the regular line', () => {
  const { queue, tick, join } = setup();
  join(false, true);
  join(true, true);
  join(true, true);
  join(true, true);
  const order = [1, 2, 3, 4].map(() => { tick(1); return queue.callNext(bank.id, 1)!.number; });
  assert.deepEqual(order, [2, 3, 1, 4]);
});

test('check-in needs the right code, on the right day, with limited attempts', () => {
  const { queue, join } = setup();
  const ticket = join();
  const right = queue.arrivalCode(bank.id, ticket.date);
  const wrong = right === '0000' ? '1111' : '0000';
  for (let i = 0; i < 5; i++) assert.throws(() => queue.arrive(ticket.id, ticket.token, wrong), /does not match/);
  assert.throws(() => queue.arrive(ticket.id, ticket.token, right), /Too many/);

  const sunday = setup(new Date('2027-01-03T15:00:00Z'));
  const early = sunday.join();
  assert.equal(early.date, '2027-01-04');
  assert.throws(() => sunday.queue.arrive(early.id, early.token, '0000'), /Check-in opens/);
});

test('another person cannot read or cancel a ticket, and views hide the token', () => {
  const { queue, join } = setup();
  const ticket = join();
  assert.throws(() => queue.view(ticket.id, 'guess'), /not found/);
  assert.throws(() => queue.cancel(ticket.id, ''), /not found/);
  assert.equal('token' in queue.view(ticket.id, ticket.token), false);
  assert.equal(JSON.stringify(queue.board(bank.id)).includes(ticket.token), false);
});

test('a missed customer can check in again', () => {
  const { queue, join } = setup();
  const ticket = join(false, true);
  queue.callNext(bank.id, 1);
  queue.finish(ticket.id, 'missed');
  const again = queue.arrive(ticket.id, ticket.token, queue.arrivalCode(bank.id, ticket.date));
  assert.equal(again.status, 'arrived');
});

test('the estimate is a range based on who is actually here', () => {
  const { queue, join } = setup();
  join();
  join(false, true);
  const mine = join();
  const e = queue.view(mine.id, mine.token).estimate;
  assert.deepEqual([e.aheadHere, e.aheadTotal], [1, 2]);
  assert.ok(e.minMinutes < e.maxMinutes);
  assert.equal(estimate([], bank).maxMinutes, 0);
});

test('typical waits are only reported with enough visits', () => {
  const visit = { arrivedAt: '2027-01-04T15:00:00Z', calledAt: '2027-01-04T15:12:00Z' };
  const visits = (n: number) => Array.from({ length: n }, () => visit) as never;
  assert.deepEqual(waitByHour(visits(4), () => 10), []);
  assert.deepEqual(waitByHour(visits(5), () => 10), [{ hour: 10, minutes: 12 }]);
});

test('the arrivals export counts visits without personal data', () => {
  const { queue, join } = setup();
  join(false, true);
  join(true, true);
  join();
  assert.equal(queue.arrivalsCsv(), 'date,hour,branch_id,service_id,arrivals\n2027-01-04,10,hwt-bank,teller,2\n');
});

test('the daily limit and unknown input are rejected', () => {
  const small = { ...config, branches: [{ ...bank, dailyLimit: 1 }] };
  const queue = new QueueService(small, new Store(), () => MONDAY);
  queue.join(bank.id, 'teller', false);
  assert.throws(() => queue.join(bank.id, 'teller', false), /full/);
  assert.throws(() => queue.join(bank.id, 'nope', false), /Unknown service/);
  assert.throws(() => queue.callNext(bank.id, 9), /Unknown counter/);
});

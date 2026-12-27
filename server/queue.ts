// Pure queue rules: no storage, clock or HTTP, so each rule can be tested alone.
import type { Branch, Ticket } from './types.ts';

/** After this many priority customers in a row, a waiting regular customer is called. */
export const MAX_PRIORITY_STREAK = 2;
const MIN_SAMPLES_FOR_AVERAGE = 5;
const MIN_SAMPLES_PER_HOUR = 5;

const byNumber = (a: Ticket, b: Ticket) => a.number - b.number;
const isWaiting = (t: Ticket) => t.status === 'queued' || t.status === 'arrived';
const minutesBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 60000;

/** Who should be called next. Only people who have checked in at the branch qualify. */
export function pickNext(today: Ticket[]): Ticket | undefined {
  const here = today.filter((t) => t.status === 'arrived').sort(byNumber);
  const priority = here.find((t) => t.priority);
  const regular = here.find((t) => !t.priority);
  if (!priority || !regular) return priority ?? regular;

  const recent = today
    .filter((t) => t.calledAt)
    .sort((a, b) => b.calledAt!.localeCompare(a.calledAt!))
    .slice(0, MAX_PRIORITY_STREAK);
  const streakFull = recent.length === MAX_PRIORITY_STREAK && recent.every((t) => t.priority);
  return streakFull ? regular : priority;
}

export function averageMinutes(today: Ticket[], branch: Branch): number {
  const done = today
    .filter((t) => t.status === 'served' && t.calledAt && t.finishedAt)
    .map((t) => minutesBetween(t.calledAt!, t.finishedAt!));
  if (done.length >= MIN_SAMPLES_FOR_AVERAGE) {
    return done.reduce((sum, m) => sum + m, 0) / done.length;
  }
  return branch.services.reduce((sum, s) => sum + s.minutes, 0) / branch.services.length;
}

export interface Estimate { aheadHere: number; aheadTotal: number; minMinutes: number; maxMinutes: number }

/**
 * A range, not one number: the low end assumes people who have not arrived never show,
 * the high end assumes they all do. Omit the ticket to estimate for a new joiner.
 */
export function estimate(today: Ticket[], branch: Branch, ticket?: Ticket): Estimate {
  const ahead = today.filter((t) => {
    if (!isWaiting(t) || t.id === ticket?.id) return false;
    if (!ticket) return true;
    if (t.priority !== ticket.priority) return t.priority;
    return t.number < ticket.number;
  });
  const aheadHere = ahead.filter((t) => t.status === 'arrived').length;
  const perCustomer = averageMinutes(today, branch) / branch.counters;
  return {
    aheadHere,
    aheadTotal: ahead.length,
    minMinutes: Math.round(aheadHere * perCustomer),
    maxMinutes: Math.round(ahead.length * perCustomer),
  };
}

/** Typical wait by hour of arrival, from recorded visits only. Hours with little data are left out. */
export function waitByHour(history: Ticket[], hourOf: (iso: string) => number): { hour: number; minutes: number }[] {
  const waits = new Map<number, number[]>();
  for (const t of history) {
    if (!t.arrivedAt || !t.calledAt) continue;
    const hour = hourOf(t.arrivedAt);
    waits.set(hour, [...(waits.get(hour) ?? []), minutesBetween(t.arrivedAt, t.calledAt)]);
  }
  return [...waits]
    .filter(([, list]) => list.length >= MIN_SAMPLES_PER_HOUR)
    .map(([hour, list]) => {
      const sorted = list.sort((a, b) => a - b);
      return { hour, minutes: Math.round(sorted[Math.floor(sorted.length / 2)]) };
    })
    .sort((a, b) => a.hour - b.hour);
}

import type { Branch } from './types.ts';

// Jamaica is UTC-5 all year (no daylight saving), so a fixed offset is enough.
const JAMAICA_OFFSET_MS = -5 * 60 * 60 * 1000;

export function jamaicaTime(now: Date): { date: string; time: string; hour: number } {
  const iso = new Date(now.getTime() + JAMAICA_OFFSET_MS).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16), hour: Number(iso.slice(11, 13)) };
}

export function isOpenDay(branch: Branch, date: string, holidays: string[]): boolean {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return branch.openDays.includes(weekday) && !holidays.includes(date);
}

/** The day a ticket taken now is for: today until closing time, otherwise the next open day. */
export function serviceDate(branch: Branch, now: Date, holidays: string[]): string {
  const { date, time } = jamaicaTime(now);
  if (time < branch.closes && isOpenDay(branch, date, holidays)) return date;
  const day = new Date(`${date}T00:00:00Z`);
  for (let i = 0; i < 31; i++) {
    day.setUTCDate(day.getUTCDate() + 1);
    const next = day.toISOString().slice(0, 10);
    if (isOpenDay(branch, next, holidays)) return next;
  }
  throw new Error(`No open day found for ${branch.id}`);
}

import { useCallback, useEffect, useState } from 'react';
import type { Branch, Status, Ticket } from '../../server/types';

export interface Estimate { aheadHere: number; aheadTotal: number; minMinutes: number; maxMinutes: number }
export type BranchSummary = Branch & {
  serviceDate: string;
  estimate: Estimate;
  waitByHour: { hour: number; minutes: number }[];
};
export type TicketView = Omit<Ticket, 'token' | 'wrongCodes'> & {
  branchName: string;
  serviceName: string;
  isToday: boolean;
  estimate: Estimate;
};
export interface Board { date: string; arrivalCode: string; tickets: Omit<Ticket, 'token'>[] }
export type { Status };

export async function api<T>(path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error ?? 'Cannot reach the queue server');
  }
  return data as T;
}

// Hosted copies poll less often, to stay within the storage allowance.
const MIN_POLL_MS = Number(import.meta.env.VITE_MIN_POLL_MS ?? 0);

/** Re-reads on an interval so queue positions stay current, pausing while the page is hidden. */
export function usePolled<T>(load: () => Promise<T>, everyMs = 5000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try {
      setData(await load());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    }
  }, [load]);

  useEffect(() => {
    refresh();
    const whenVisible = () => {
      if (!document.hidden) refresh();
    };
    const timer = setInterval(whenVisible, Math.max(everyMs, MIN_POLL_MS));
    document.addEventListener('visibilitychange', whenVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', whenVisible);
    };
  }, [refresh, everyMs]);

  return { data, error, refresh };
}

// The ticket secret stays on the customer's own device; no account or personal details needed.
const KEY = 'prequeue-tickets';
export const savedTickets = (): Record<string, string> => JSON.parse(localStorage.getItem(KEY) ?? '{}');
export const saveTicket = (id: string, token: string) =>
  localStorage.setItem(KEY, JSON.stringify({ ...savedTickets(), [id]: token }));

export const waitText = (e: Estimate) =>
  e.maxMinutes === 0 ? 'No wait' : e.minMinutes === e.maxMinutes ? `About ${e.maxMinutes} min` : `${e.minMinutes}–${e.maxMinutes} min`;

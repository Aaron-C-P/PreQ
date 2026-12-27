export interface Service { id: string; name: string; minutes: number }

export interface Branch {
  id: string;
  prefix: string;
  name: string;
  parish: string;
  kind: string;
  opens: string;
  closes: string;
  openDays: number[];
  counters: number;
  dailyLimit: number;
  services: Service[];
}

export interface Estimate { aheadHere: number; aheadTotal: number; minMinutes: number; maxMinutes: number }

export interface Config { branches: Branch[]; holidays: string[] }

export type Status = 'queued' | 'arrived' | 'serving' | 'served' | 'missed' | 'cancelled';

export interface Ticket {
  id: string;
  token: string;
  branchId: string;
  serviceId: string;
  date: string;
  number: number;
  code: string;
  priority: boolean;
  status: Status;
  joinedAt: string;
  arrivedAt?: string;
  calledAt?: string;
  finishedAt?: string;
  counter?: number;
  wrongCodes?: number;
}

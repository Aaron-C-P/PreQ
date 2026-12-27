import type { Ticket } from './types.ts';

export type PublicTicket = Omit<Ticket, 'token' | 'wrongCodes'>;

/** A ticket without the owner's secret, safe to send to staff screens. */
export function publicTicket(ticket: Ticket): PublicTicket {
  const copy: Partial<Ticket> = { ...ticket };
  delete copy.token;
  delete copy.wrongCodes;
  return copy as PublicTicket;
}

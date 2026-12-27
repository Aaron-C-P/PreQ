import type { Estimate, Branch } from './types.ts';

export type Summary = Branch & { serviceDate: string; estimate: Estimate };
export interface Forecast { branches: { id: string; forecast: { date: string; expected: number }[] }[] }
export interface Advice {
  answer: string;
  branchId: string | null;
  serviceId: string | null;
  /** "ai" when a language model chose; "built-in" when keyword rules did. */
  source: 'ai' | 'built-in';
}
interface Pick { branchId: string; serviceId: string; tip?: string }

const MODEL = 'anthropic/claude-haiku-4.5';
const RETRY_AFTER_MS = 10 * 60 * 1000;

const PLACES: Record<string, RegExp> = {
  'hwt-bank': /half[\s-]?way|hwt|st\.? andrew/i,
  'mobay-bank': /mo ?bay|montego|st\.? james/i,
  'kgn-office': /kingston|downtown|office/i,
};
const SERVICES: [string, RegExp][] = [
  ['cs', /card|account|loan|mortgage|customer service|open(ing)? an?|statement|online banking|complain/i],
  ['teller', /cash|che(que|ck)|deposit|withdraw|money|bill|teller|pay|exchange|lodge/i],
  ['docs', /form|document|certif|licen[cs]e|registration|passport/i],
  ['general', /enquir|inquir|question|information|ask/i],
];

const dayName = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-JM', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });

const offers = (branch: Summary, serviceId: string) => branch.services.some((s) => s.id === serviceId);

/** Keyword matching: the named branch, otherwise the shortest wait that offers the service. */
export function matchByRules(question: string, branches: Summary[]): Pick | null {
  const serviceId = SERVICES.find(([, words]) => words.test(question))?.[0];
  const named = branches.find((b) => PLACES[b.id]?.test(question));
  if (!serviceId && !named) return null;
  const options = named ? [named] : branches.filter((b) => offers(b, serviceId!));
  const branch = [...options].sort((a, b) => a.estimate.maxMinutes - b.estimate.maxMinutes)[0];
  if (!branch) return null;
  return { branchId: branch.id, serviceId: serviceId && offers(branch, serviceId) ? serviceId : branch.services[0].id };
}

/** The numbers in an answer always come from the queue and forecast, never from a model. */
function facts(pick: Pick, branches: Summary[], forecast: Forecast | undefined, today: string): string {
  const branch = branches.find((b) => b.id === pick.branchId)!;
  const service = branch.services.find((s) => s.id === pick.serviceId)!;
  const { aheadTotal, minMinutes, maxMinutes } = branch.estimate;
  const wait = maxMinutes === 0 ? 'no wait right now' : `about ${minMinutes} to ${maxMinutes} minutes`;
  const quiet = forecast?.branches.find((b) => b.id === branch.id)?.forecast
    .filter((d) => d.date >= today).slice(0, 5).sort((a, b) => a.expected - b.expected)[0];
  return `Try ${branch.name} for ${service.name.toLowerCase()}. Queue for ${dayName(branch.serviceDate)}: ${aheadTotal} in line, ${wait}. It opens ${branch.opens} to ${branch.closes}.`
    + (quiet ? ` If you can choose your day, ${dayName(quiet.date)} looks quietest soon (sample forecast).` : '');
}

export function createAssistant(forecast?: Forecast, fetcher: typeof fetch = fetch) {
  let pausedUntil = 0;

  async function askModel(question: string, branches: Summary[], key: string): Promise<Pick | null> {
    const menu = branches.map((b) => ({
      branchId: b.id, name: b.name, parish: b.parish, minutesWait: b.estimate.maxMinutes,
      services: b.services.map((s) => ({ serviceId: s.id, name: s.name })),
    }));
    const response = await fetcher('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 200,
        messages: [
          {
            role: 'system',
            content: 'You help people in Jamaica choose a queue. Reply with only JSON: {"branchId":"","serviceId":"","tip":""}. '
              + 'Pick from the menu. Prefer a branch the person names, otherwise the shortest wait. "tip" is one short '
              + 'sentence on what to bring or expect, with no numbers, times or promises. If the message is not about '
              + `visiting a bank or service office, use empty strings. Menu: ${JSON.stringify(menu)}`,
          },
          { role: 'user', content: question },
        ],
      }),
    });
    if (!response.ok) throw new Error(`AI service answered ${response.status}`);
    const text = ((await response.json()) as { choices: { message: { content: string } }[] }).choices[0].message.content;
    const pick = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Pick;
    const branch = branches.find((b) => b.id === pick.branchId);
    return branch && offers(branch, pick.serviceId) ? pick : null;
  }

  return async (question: string, branches: Summary[], today: string, key?: string): Promise<Advice> => {
    let pick: Pick | null = null;
    let source: Advice['source'] = 'built-in';
    if (key && Date.now() >= pausedUntil) {
      try {
        pick = await askModel(question, branches, key);
        if (pick) source = 'ai';
      } catch (error) {
        console.error(error);
        pausedUntil = Date.now() + RETRY_AFTER_MS;
      }
    }
    pick ??= matchByRules(question, branches);
    if (!pick) {
      return {
        answer: 'Tell me what you need to do, such as deposit a cheque, replace a card or submit a form, and where, for example Half Way Tree, Montego Bay or Kingston.',
        branchId: null, serviceId: null, source,
      };
    }
    const tip = typeof pick.tip === 'string' && !/\d/.test(pick.tip) ? ` ${pick.tip.slice(0, 160)}` : '';
    return { answer: facts(pick, branches, forecast, today) + tip, branchId: pick.branchId, serviceId: pick.serviceId, source };
  };
}

import type { ServerCaller } from '@raylinea/data';

/**
 * How the cookie of a person gets from the request to the page that is drawn for them, on the server and
 * nowhere else. What a layout hands to a client part is written into the page, so only a number goes that
 * way: whoever draws the page gives it back once, and it opens nothing after that.
 */
export interface Caller extends ServerCaller {
  /** Where the api stands for this server. */
  readonly baseUrl: string;
}

/** A page that was never drawn, as in a move between two pages: nobody comes for it. */
const WAITS_MS = 10_000;
/** The request and the page are two graphs of modules in one process, and share only the globe. */
const PLACE = Symbol.for('raylinea.callers');
const shared = globalThis as { [PLACE]?: Map<string, Caller> };

export function leaveCaller(caller: Caller): string {
  const callers = shared[PLACE] ?? new Map<string, Caller>();
  shared[PLACE] = callers;
  const ticket = crypto.randomUUID();
  callers.set(ticket, caller);
  setTimeout(() => callers.delete(ticket), WAITS_MS).unref();
  return ticket;
}

/** `undefined` in a browser, and for a number that was given back before. */
export function takeCaller(ticket: string): Caller | undefined {
  const caller = shared[PLACE]?.get(ticket);
  shared[PLACE]?.delete(ticket);
  return caller;
}

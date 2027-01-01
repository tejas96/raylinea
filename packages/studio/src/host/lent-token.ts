import type { BorrowedToken, Lent } from '@raylinea/data';

/** Who lends this page its sign-in, and how the two speak. */
interface Lender {
  readonly ask: () => void;
  /** Runs `onLent` for each answer, for as long as the page lives. */
  readonly hear: (onLent: (lent: Lent) => void) => void;
  readonly waitMs: number;
  /** What no answer in that time reads as. */
  readonly silence: Lent;
}

/**
 * A sign-in lent to this page: asked for when the page starts and again when it lapses, kept in memory
 * alone — never stored and never in the address. Callers that wait together ask once.
 */
export function lentBy(lender: Lender): BorrowedToken {
  let held: Lent | null = null;
  let pending: Promise<Lent> | null = null;
  let settle: ((lent: Lent) => void) | null = null;
  lender.hear((lent) => {
    // A lender that cannot say now is asked again by the next call.
    held = lent.kind === 'not-now' ? null : lent;
    settle?.(lent);
  });
  const asked = (): Promise<Lent> => {
    pending ??= new Promise<Lent>((resolve) => {
      const wait = setTimeout(() => settle?.(lender.silence), lender.waitMs);
      settle = (lent) => {
        clearTimeout(wait);
        pending = null;
        settle = null;
        resolve(lent);
      };
      lender.ask();
    });
    return pending;
  };
  return {
    current: () => (held === null ? asked() : Promise.resolve(held)),
    renew: () => {
      held = null;
      return asked();
    },
  };
}

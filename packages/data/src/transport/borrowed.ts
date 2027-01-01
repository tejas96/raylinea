import type { SessionLoss, TokenRefusal } from '@raylinea/domain';
import { NetworkError } from '../errors/errors';

const UNAUTHENTICATED = 401;

/** What the lender answered: a token, or why there is none. */
export type Lent =
  | { readonly kind: 'token'; readonly token: string }
  | { readonly kind: TokenRefusal };

/**
 * A sign-in another app lends a page: the phone shows a web page in its web view, and a product shows
 * the studio in a frame. Each hands it a short-lived token, never its own session. `current` waits for
 * the first token; `renew` asks the lender for a fresh one after a 401.
 */
export interface BorrowedToken {
  current(): Promise<Lent>;
  renew(): Promise<Lent>;
}

/**
 * A borrowed token holds no session to refresh: a 401 asks the lender once for a fresh token and
 * sends again. A lender whose person is signed out, or has no right any more, ends the page's session; one
 * that cannot say now leaves the call unanswered, as a lost line does, so a change waits.
 */
export async function renewedBorrowed<Answer extends { readonly status: number }>(
  config: {
    readonly token: BorrowedToken;
    /** The transport's session signals, the two a renewal reads (`SessionSignals`). */
    readonly session: {
      couldHoldSession(): boolean;
      onSessionLost(loss: SessionLoss): void;
    };
  },
  first: Answer,
  resend: () => Promise<Answer>,
  lossOf: (refused: Answer) => SessionLoss,
): Promise<Answer> {
  if (!config.session.couldHoldSession()) return first;
  const lent = await config.token.renew();
  if (lent.kind === 'not-now') throw new NetworkError();
  if (lent.kind !== 'token') {
    config.session.onSessionLost(lent.kind === 'no-right' ? 'access-removed' : 'signed-out');
    return first;
  }
  const again = await resend();
  if (again.status === UNAUTHENTICATED) config.session.onSessionLost(lossOf(again));
  return again;
}

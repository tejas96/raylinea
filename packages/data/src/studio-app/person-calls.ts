import type { AuthRepository } from '../auth/repository';
import type { StudioClient } from '../client/client';
import { bodyAt, NetworkError } from '../errors/errors';
import type { BorrowedToken } from '../transport/transport';
import type { UserRepository } from '../user/repository';

/** The two calls that the separate studio's server answers in its own shape: who is here, and their own choices. */
export function studioPersonCalls(
  api: StudioClient,
  token: BorrowedToken,
): Pick<AuthRepository, 'session'> & Pick<UserRepository, 'updateMe'> {
  return {
    async session(signal) {
      const lent = await token.current();
      // Nobody signed in: known with no call, also on a customer's page and a page being printed.
      if (lent.kind === 'signed-out') return null;
      // A call would ask the silent product again and wait as long once more.
      if (lent.kind === 'not-now') throw new NetworkError();
      return bodyAt(() => api.session.session({ fetchOptions: { signal } }), 200);
    },
    // Their name is the product's: it comes with its card and is never sent from here.
    updateMe: ({ name: _name, ...choices }) =>
      bodyAt(() => api.user.updateMe({ body: choices }), 200),
  };
}

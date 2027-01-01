import type { SessionProjection } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { normalizeClientError, toApiError } from '../errors/errors';

/**
 * The team invite as the data layer drives it: the tenant side for the Team
 * and Invite screens, the landing side for the invited person, who holds the link's token and,
 * for the accept alone, the session the invite's own phone opened.
 */
export interface InvitationRepository {
  /** The one-step join; the session moves to the company and the projection carries it. */
  accept(token: string): Promise<SessionProjection>;
}

/** The types are INFERRED from the contract, never a hand-written copy of the response. */
export function createInvitationRepository(api: ApiClient): InvitationRepository {
  return {
    async accept(token) {
      try {
        const res = await api.invitation.accept({ params: { token } });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
  };
}

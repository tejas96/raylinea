import { hasCompany } from './company';
import type { EndedAccess, SessionPhase, SessionUser } from './session';

/**
 * Where a visitor belongs, as a DECISION rather than a route: an app maps each landing to its own
 * destination and decides nothing else.
 */
export type SessionLanding = 'wait' | 'door' | 'company-step' | 'home' | 'access-removed';

/**
 * `wait` while the store is still asking who the cookies belong to — nothing is known yet and
 * nothing may render. `door` for the anonymous visitor AND the sign-in beat, so "You are in" is
 * read before the home opens. A signed-in person whose access was removed is held on
 * `access-removed`. Then the step that makes a company, and only then the home.
 */
export function landingFor(
  phase: SessionPhase,
  user: SessionUser | null,
  ended: EndedAccess | null,
): SessionLanding {
  if (phase === 'booting') return 'wait';
  if (phase !== 'signedIn') return 'door';
  if (ended !== null) return 'access-removed';
  return hasCompany(user) ? 'home' : 'company-step';
}

import { hasCompany } from './company';
import type { EndedAccess, SessionPhase, SessionUser } from './session';
import type { SetupScreenStep, SetupStepOwed } from './setup-step';

/** The landing each setup step with a screen draws. */
const LANDING_OF_STEP = {
  language: 'language-step',
  what_you_sell: 'what-you-sell-step',
  business_profile: 'company-profile-step',
  invite_team: 'invite-team-step',
  ready: 'ready-step',
} as const satisfies Record<SetupScreenStep, string>;
export type SetupLanding = (typeof LANDING_OF_STEP)[SetupScreenStep];
const SETUP_LANDINGS: readonly SessionLanding[] = Object.values(LANDING_OF_STEP);

/**
 * Where a visitor belongs, as a DECISION rather than a route. Both platforms ask the same
 * question and answered it in different shapes: the web computed a path, the phone a pair of
 * booleans its navigator branched on, and the rule — a verified number with no company
 * belongs on the company step, not inside — was written twice and could part.
 *
 * A route is each app's own (`/home` against a `Home` screen name), so it is not the shared
 * fact; the landing is. Each app maps these to its own destinations and nothing else.
 */
export type SessionLanding =
  | 'wait'
  | 'door'
  | 'company-step'
  | SetupLanding
  | 'home'
  | 'access-removed';

/**
 * `wait` while the store is still asking who the cookies belong to — nothing is known yet and
 * nothing may render. `door` for the anonymous visitor AND the sign-in beat, so "You are in" is
 * read before the home opens. A signed-in person whose access was removed is held on
 * `access-removed` (`S1.wrong.4`). Then the step that makes a company, then the setup
 * step that company still owes — `wait` again while that is being read — and only then the home.
 */
export function landingFor(
  phase: SessionPhase,
  user: SessionUser | null,
  ended: EndedAccess | null,
  owed: SetupStepOwed,
): SessionLanding {
  if (phase === 'booting') return 'wait';
  if (phase !== 'signedIn') return 'door';
  if (ended !== null) return 'access-removed';
  if (!hasCompany(user)) return 'company-step';
  if (owed === 'wait') return 'wait';
  return owed === null ? 'home' : LANDING_OF_STEP[owed];
}

/** Whether a setup step is drawn for this landing, in the home's place. */
export function isSetupLanding(landing: SessionLanding): landing is SetupLanding {
  return SETUP_LANDINGS.includes(landing);
}

import type { SessionLanding } from '@raylinea/domain';

/** The routes the door sends people between — `/login` and where a signed-in person belongs. */
export const LOGIN_ROUTE = '/login';
export const HOME_ROUTE = '/home';
/** Where Google's sign-in page sends the tab back; registered on the web OAuth client. */
export const GOOGLE_RETURN_ROUTE = '/login/google';

/**
 * This app's route for each landing `landingFor` can answer. The DECISION is domain's; only these
 * paths are web's.
 *
 * `wait` is excluded because it is not a destination — nothing is known yet and nothing renders.
 * Typed as a `Record` rather than left to inference, so a landing added in domain fails to
 * compile HERE, naming the missing key, instead of surfacing as an index error at the call site.
 */
export const ROUTE_OF: Record<Exclude<SessionLanding, 'wait'>, string> = {
  door: LOGIN_ROUTE,
  'company-step': HOME_ROUTE,
  'language-step': HOME_ROUTE,
  'what-you-sell-step': HOME_ROUTE,
  'company-profile-step': HOME_ROUTE,
  'invite-team-step': HOME_ROUTE,
  'ready-step': HOME_ROUTE,
  home: HOME_ROUTE,
  'access-removed': HOME_ROUTE,
};

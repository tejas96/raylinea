import type { SessionUser } from './session';

/** A signed-in person belongs inside only with a company; without one they belong on the company step. */
export function hasCompany(user: SessionUser | null): boolean {
  return user !== null && user.tenant !== null;
}

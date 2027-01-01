import { CAPABILITY_MATRIX, type Capability } from './capabilities';
import type { RolePreset } from './roles';

/**
 * The whole permission model: a capability is granted if ANY held preset's cell grants it. No AND, no
 * precedence, no negative grant, no per-person flag — to know what someone can do, you look at their
 * roles. Zero roles never grant anything.
 *
 * PURE on purpose: no clock, no database, no session. The API resolves the current membership and
 * passes the roles in; this decides.
 */
export function can(roles: readonly RolePreset[], capability: Capability): boolean {
  return roles.some((role) => CAPABILITY_MATRIX[capability][role]);
}

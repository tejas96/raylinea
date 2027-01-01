/**
 * Authorization policy — pure, and deliberately the bottom layer.
 *
 * It knows nothing about the identity library, sessions, tenants or HTTP. The API resolves
 * the current membership's roles and asks; this answers. There
 * is ONE deny-by-default guard over exactly this, so that a new role is never a
 * repo-wide sweep of `if role === …`.
 */

export { acceptsAdministration, keepsControl, keepsOwnAdmin } from './administration';
export type { Capability } from './capabilities';
export { CAPABILITY_MATRIX } from './capabilities';
export type {
  CapabilityGrant,
  CapabilityRow,
  CapabilityRowKey,
  LadderScope,
  VisibilityCell,
  VisibilityDomain,
  VisibilityRow,
  VisibilityScope,
} from './cells';
export { VISIBILITY_DOMAINS } from './cells';
export type { GrantLine } from './grant-line';
export { grantLine, isCovered } from './grant-line';
export { holdsOutright } from './outright';
export { can, grantedCapabilities, limitsOn, visibilityIn } from './policy';
export type { ReferenceLine, ReferenceRow, ReferenceScope, RoleReference } from './reference';
export {
  limitScope,
  REFERENCE_ROWS,
  REFERENCE_SCOPES,
  roleReference,
  visibilityScope,
} from './reference';
export type { Rights, StudioAccess, StudioStanding } from './rights';
export { may, mayFully, rightsOfAccess, rightsOfRoles, STUDIO_ACCESS } from './rights';
export type { RoleCard, RoleCardDecider, RoleCardLineKey, RoleCardNames } from './role-card';
export {
  ROLE_CARD_LIMITS,
  ROLE_CARD_LINES,
  ROLE_CARD_OWNERS_SHOWN,
  roleCard,
} from './role-card';
export type { RoleKind } from './role-kinds';
export { ROLE_KINDS, roleKind, signsAsOwnWork } from './role-kinds';
export type { RolePreset } from './roles';
export { FOUNDER_ROLE, inMatrixOrder, ROLE_PRESETS } from './roles';
export type { HeldCell, ReachedThrough, ResolvedVisibility } from './visibility';
export { DOMAIN_LADDERS, resolveVisibility, VISIBILITY_MATRIX } from './visibility';

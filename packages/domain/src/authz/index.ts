/**
 * Authorization policy — pure, and deliberately the bottom layer.
 *
 * It knows nothing about the identity library, sessions, tenants or HTTP. The API resolves
 * the current membership's roles and asks; this answers. There
 * is ONE deny-by-default guard over exactly this, so that a new role is never a
 * repo-wide sweep of `if role === …`.
 */

export { acceptsAdministration, keepsControl, keepsOwnAdmin } from './administration';
export { CAPABILITY_MATRIX, type Capability } from './capabilities';
export { can } from './policy';
export { FOUNDER_ROLE, inMatrixOrder, ROLE_PRESETS, type RolePreset } from './roles';

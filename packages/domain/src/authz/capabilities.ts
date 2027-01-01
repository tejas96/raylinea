import type { RolePreset } from './roles';

/**
 * What each preset may do in one row. `Record<RolePreset, …>` is the mechanism, not decoration: a
 * thirteenth preset fails to compile until every row states its cell. There is no default — an
 * unstated cell is exactly how a permission silently appears.
 */
type CapabilityRow = Readonly<Record<RolePreset, boolean>>;

const OWNER_ALONE: CapabilityRow = {
  epc_owner: true,
  sales_manager: false,
  sales_executive: false,
  survey_engineer: false,
  design_engineer: false,
  project_manager: false,
  field_technician: false,
  installation_team_member: false,
  hr_admin: false,
  finance: false,
  operations: false,
  marketing: false,
};

/**
 * The capability matrix, so the guard's argument is exhaustively typed. A row joins with the module
 * that needs it (Law 9), and the union is never widened by a screen or a handler.
 *
 * Rows are phrased as ACTS, never as CRUD on entities: "manage team" is a row, "update users" is not.
 */
export const CAPABILITY_MATRIX = {
  'onboarding.manage_team': OWNER_ALONE,
  'onboarding.manage_tenant_settings': OWNER_ALONE,
} as const satisfies Record<string, CapabilityRow>;

/** Every capability the product knows, by id. */
export type Capability = keyof typeof CAPABILITY_MATRIX;

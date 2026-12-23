/**
 * The twelve fixed preset roles. They supersede the retired six-value set, which must not be restored.
 *
 * A readonly tuple rather than a Zod enum because domain carries no dependencies — contracts
 * declares `z.enum(ROLE_PRESETS)` from this exact list, so the two can never disagree.
 *
 * ORDER IS PART OF THE SPEC. The column order of every permission matrix is this one, and the role-administration screens render the same order. Sorting this
 * alphabetically would silently reorder every matrix a reader compares.
 *
 * Identifiers are market-neutral snake_case; the DISPLAY names (EPC Owner,
 * Sales Manager, …) are user-visible copy and live in `packages/i18n` — never here.
 *
 * Presets are FIXED: no editor, no duplicate-from-preset, no tenant-created role.
 * Stacking them is the only widening mechanism there is.
 */
export const ROLE_PRESETS = [
  'epc_owner',
  'sales_manager',
  'sales_executive',
  'survey_engineer',
  'design_engineer',
  'project_manager',
  'field_technician',
  'installation_team_member',
  'hr_admin',
  'finance',
  'operations',
  'marketing',
] as const;

export type RolePreset = (typeof ROLE_PRESETS)[number];

/** The role the person who creates a company holds from its first second. */
export const FOUNDER_ROLE = 'epc_owner' satisfies RolePreset;

/**
 * A set of presets in the order the matrix fixes — the order chips render in and records
 * compare in, so one set always reads the same whatever order a request typed it, and a preset
 * typed twice is held once.
 */
export function inMatrixOrder(presets: Iterable<RolePreset>): RolePreset[] {
  const held = new Set(presets);
  return ROLE_PRESETS.filter((preset) => held.has(preset));
}

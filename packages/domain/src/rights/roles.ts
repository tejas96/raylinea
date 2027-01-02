/**
 * The roles a company starts with. A role that a company makes is a copy of one of these and keeps its
 * name as `preset`: the reset and the rules below read it.
 */
export const ROLE_PRESETS = [
  'owner',
  'admin',
  'sales',
  'designer',
  'projectManager',
  'fieldTechnician',
  'accounts',
  'channelPartner',
] as const;
export type RolePreset = (typeof ROLE_PRESETS)[number];

/** The owner may always do everything, and a partner lives in a portal of its own: only the name changes. */
const NAME_ONLY: readonly RolePreset[] = ['owner', 'channelPartner'];

/** Whether the rights of a role may change, and so whether it may be copied. */
export function isRoleOpen(preset: RolePreset): boolean {
  return !NAME_ONLY.includes(preset);
}

/** Who works from outside: they see nobody of the team but themselves. */
export const OUTSIDE_PRESETS: readonly RolePreset[] = ['channelPartner'];

export function isFromOutside(preset: string): boolean {
  return OUTSIDE_PRESETS.some((each) => each === preset);
}

export const ROLE_NAME_MAX = 60;
export const ROLE_NOTE_MAX = 300;

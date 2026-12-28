import {
  type CapabilityRow,
  DENIED,
  GRANTED,
  scope,
  type VisibilityDomain,
  type VisibilityRow,
} from './cells';
import { CRM_VISIBILITY } from './crm';

/**
 * Design studio. Every cell is a fixed ruling; a placeholder row of this module is
 * appended HERE by its first slice (Law 9), never typed into a screen or a handler.
 */
export const STUDIO_ROWS = {
  // Create and edit designs — the two sales presets draft; sign-off stays the row below
  'studio.create_edit_designs': {
    rowKey: 'F2.M05.create-edit-designs',
    grants: {
      epc_owner: GRANTED,
      sales_manager: GRANTED,
      sales_executive: GRANTED,
      survey_engineer: DENIED,
      design_engineer: GRANTED,
      project_manager: DENIED,
      field_technician: DENIED,
      installation_team_member: DENIED,
      hr_admin: DENIED,
      finance: DENIED,
      operations: DENIED,
      marketing: DENIED,
    },
  },
  // Approve designs (sign-off): sign one, send it back, take a sign back; who drew it may too
  'studio.approve_designs': {
    rowKey: 'F2.M05.approve-designs',
    grants: {
      epc_owner: GRANTED,
      sales_manager: DENIED,
      sales_executive: DENIED,
      survey_engineer: DENIED,
      design_engineer: GRANTED,
      project_manager: DENIED,
      field_technician: DENIED,
      installation_team_member: DENIED,
      hr_admin: DENIED,
      finance: DENIED,
      operations: DENIED,
      marketing: DENIED,
    },
  },
} as const satisfies Record<string, CapabilityRow>;

export const STUDIO_VISIBILITY = {
  // Design visibility scope: a design is read with its lead, and by who prices or buys for it
  designs: {
    rowKey: 'F2.M05.design-visibility',
    cells: {
      ...CRM_VISIBILITY.leads.cells,
      finance: scope('all', '(read-only)'),
      operations: scope('all', '(read-only)'),
      marketing: scope('own', 'captures until triage'),
    },
  },
} as const satisfies Partial<Record<VisibilityDomain, VisibilityRow>>;

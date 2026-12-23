import { type CapabilityRow, DENIED, GRANTED } from './cells';

/**
 * Customer-link surfaces. The Project Manager holds both rows since proposals shipped:
 * after Won the project's manager is the person the link names, and a customer who loses their
 * phone mid-install is served by them (owner ruling 2026-11-13). Every cell is a fixed ruling; a
 * placeholder row of this module is appended HERE by its first slice (Law 9), never typed into a screen or a handler.
 */
export const CUSTOMER_LINK_ROWS = {
  // Mint, label and re-mint a customer link for a named contact
  'customer_link.mint_customer_link': {
    rowKey: 'F2.F5.mint-customer-link',
    grants: {
      epc_owner: GRANTED,
      sales_manager: GRANTED,
      sales_executive: GRANTED,
      survey_engineer: DENIED,
      design_engineer: DENIED,
      project_manager: GRANTED,
      field_technician: DENIED,
      installation_team_member: DENIED,
      hr_admin: DENIED,
      finance: DENIED,
      operations: DENIED,
      marketing: DENIED,
    },
  },
  // Revoke a customer link, including regenerate-with-revoke
  'customer_link.revoke_customer_link': {
    rowKey: 'F2.F5.revoke-customer-link',
    grants: {
      epc_owner: GRANTED,
      sales_manager: GRANTED,
      sales_executive: GRANTED,
      survey_engineer: DENIED,
      design_engineer: DENIED,
      project_manager: GRANTED,
      field_technician: DENIED,
      installation_team_member: DENIED,
      hr_admin: DENIED,
      finance: DENIED,
      operations: DENIED,
      marketing: DENIED,
    },
  },
} as const satisfies Record<string, CapabilityRow>;

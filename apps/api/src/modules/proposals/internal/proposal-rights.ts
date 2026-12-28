import type { ProposalDetail } from '@raylinea/contracts';
import { can, holdsOutright, type RolePreset } from '@raylinea/domain';

/** What the reader may do with proposals, from the presets they hold (`F2.M06.*`, `F2.M01.*`). */
export function rightsOf(roles: readonly RolePreset[]): ProposalDetail['rights'] {
  // A limited catalog grant — Finance's "view prices & margins" — reads cost and changes no part.
  const managesParts = holdsOutright(roles, 'onboarding.manage_catalog');
  return {
    edit: can(roles, 'proposals.create_edit_proposals'),
    share: can(roles, 'proposals.send_proposals'),
    seesCost: can(roles, 'onboarding.manage_catalog'),
    writesCompanyFacts: can(roles, 'onboarding.manage_tenant_settings'),
    addsParts: managesParts || can(roles, 'onboarding.add_own_catalog_items'),
    managesParts,
    mintsLinks: can(roles, 'customer_link.mint_customer_link'),
    revokesLinks: can(roles, 'customer_link.revoke_customer_link'),
    managesBilling: can(roles, 'billing.manage_billing'),
  };
}

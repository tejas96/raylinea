import type { ProposalDetail } from '@raylinea/contracts';
import { may, mayFully, type Rights } from '@raylinea/domain';

/** What the reader may do with proposals, from the presets they hold (`F2.M06.*`, `F2.M01.*`). */
export function proposalRightsOf(rights: Rights): ProposalDetail['rights'] {
  // A limited catalog grant — Finance's "view prices & margins" — reads cost and changes no part.
  const managesParts = mayFully(rights, 'onboarding.manage_catalog');
  return {
    edit: may(rights, 'proposals.create_edit_proposals'),
    share: may(rights, 'proposals.send_proposals'),
    seesCost: may(rights, 'onboarding.manage_catalog'),
    writesCompanyFacts: mayFully(rights, 'onboarding.manage_tenant_settings'),
    addsParts: managesParts || may(rights, 'onboarding.add_own_catalog_items'),
    managesParts,
    mintsLinks: mayFully(rights, 'customer_link.mint_customer_link'),
    revokesLinks: mayFully(rights, 'customer_link.revoke_customer_link'),
    managesBilling: may(rights, 'billing.manage_billing'),
  };
}

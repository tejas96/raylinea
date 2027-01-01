import { ProposalListScreen } from '@raylinea/studio/proposals/list';
import { QuickAddForProposal } from '../../../features/quick-add-lead';

/** Route entry for /proposals — routing only; the shell is this group's layout. */
export default function ProposalsPage() {
  return <ProposalListScreen NewCustomer={QuickAddForProposal} />;
}

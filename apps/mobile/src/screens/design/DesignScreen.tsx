import type { ProposalPageOpen } from '@raylinea/contracts';
import { leadToOpen, useDesignScreen, useProposalFilled } from '@raylinea/data/react';
import { type StaticScreenProps, useNavigation } from '@react-navigation/native';
import { useProposalMoves } from '../shared/use-proposal-moves';
import { tabRoute } from '../shell/doors';
import { useOpenTab } from '../shell/use-open-tab';
import { DesignHolding } from './components/DesignHolding';
import { StudioPage } from './components/StudioPage';
import { useStudioLeave } from './hooks/use-studio-leave';

/** A design opens at `raylinea://designs/<id>` — from its lead's Designs section and from Site details. */
type Props = StaticScreenProps<{
  designId: string;
  /** Site details saved a change: the studio opens again on the saved site. */
  siteSavedAt?: number;
  /** The step a notice opens the design on. */
  step?: string;
}>;

/**
 * One design's own page on the phone: the studio, the web's own page
 * in a web view, edge to edge inside the safe areas. A design whose site has no place yet names
 * the design and offers the phone's own Site details first.
 */
export function DesignScreen({ route }: Props) {
  const navigation = useNavigation();
  const openTab = useOpenTab();
  const proposals = useProposalMoves();
  const filled = useProposalFilled();
  const { designId, siteSavedAt } = route.params;
  const { read } = useDesignScreen(designId);
  const detail = read.kind === 'ready' ? read.value : null;
  const back = () => {
    const leadId = detail === null ? null : leadToOpen(detail.subject);
    if (navigation.canGoBack()) navigation.goBack();
    else if (leadId !== null) navigation.navigate('LeadDetail', { leadId });
    else openTab(detail === null ? tabRoute.leads : tabRoute.home);
  };
  const studioLeave = useStudioLeave(back);
  if (detail !== null && detail.site.pin !== null) {
    // Site details open over the studio; their save, Cancel and the system back come back to it.
    const toSite = () => navigation.navigate('SiteDetails', { designId });
    const toProposal = (proposalId: string, page: ProposalPageOpen) => {
      filled(proposalId, leadToOpen(detail.subject));
      if (page === 'builder') proposals.toBuilder(proposalId);
      else proposals.toProposal(proposalId);
    };
    return (
      // Another design opened in place is another page.
      <StudioPage
        key={designId}
        designId={designId}
        savedAt={siteSavedAt}
        asked={route.params}
        onLeave={studioLeave.leave}
        onSite={toSite}
        onProposal={toProposal}
        onUnsent={studioLeave.onUnsent}
        leaveAsks={studioLeave.leaveAsks}
      />
    );
  }
  return <DesignHolding read={read} onBack={back} />;
}

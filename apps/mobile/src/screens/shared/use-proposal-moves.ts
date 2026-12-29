import type { ComposedMessage } from '@raylinea/contracts';
import { DOOR_SEGMENT, SETTINGS_SEGMENT } from '@raylinea/domain';
import { StackActions, useNavigation } from '@react-navigation/native';
import { Linking, Platform, Share } from 'react-native';
import { tabRoute } from '../shell/doors';
import { useOpenTab } from '../shell/use-open-tab';
import { openInside } from './open-inside';
import { openOutside } from './open-outside';

/**
 * The address the builder stands at, as the web's `/proposals/<id>/build`. Its route
 * row is the builder slice's (`navigation/routes/app.ts`): a proposal screen opens it by address,
 * through the link table, so the two meet nowhere else.
 */
export const proposalBuildAddress = (proposalId: string): string =>
  `${DOOR_SEGMENT.proposals}/${proposalId}/build`;

/**
 * The design at its Result: back to the studio where the person came from it, else it opens over this screen.
 */
export function useToDesignResult(): (designId: string) => void {
  const navigation = useNavigation();
  const back = { pop: true, merge: true };
  return (designId) => navigation.navigate('Design', { designId, step: 'result' }, back);
}

/**
 * The phone's own moves off a proposal screen — the platform adapter every proposal view model is
 * handed: the navigator, the customer's chat opened with the words typed, the phone's share sheet
 * (it holds Copy and the person's own apps — React Native's clipboard has left its core) and a
 * stored file in the phone's viewer. The person sends a message themself; nothing here claims a
 * delivery.
 */
export function useProposalMoves() {
  const navigation = useNavigation();
  const openTab = useOpenTab();
  const toDesign = useToDesignResult();
  /**
   * Hands the text to the share sheet; `handedOn` runs once the person took it somewhere. Android
   * answers "shared" even when the person backs out of the chooser, so there nothing is claimed —
   * no "copied", no "the customer has the link" — and the sheet itself was the feedback. The share
   * stays recorded on the tap.
   */
  const handOn = (text: string, handedOn: () => void, refused: () => void) => {
    void Share.share({ message: text }).then((answer) => {
      if (answer.action === Share.sharedAction && Platform.OS === 'ios') handedOn();
    }, refused);
  };
  const toLead = (leadId: string) => navigation.navigate('LeadDetail', { leadId });
  return {
    /**
     * A sub-page's way back names the proposal, so it lands on the proposal whatever lies beneath:
     * a link, a notice or the list's card may have opened the sub-page with no proposal under it
     * (as a settings page's way back lands on Settings).
     */
    back: (proposalId?: string) => {
      if (proposalId !== undefined) {
        navigation.dispatch(StackActions.popTo('ProposalTrack', { proposalId }));
      } else if (navigation.canGoBack()) navigation.goBack();
      else openTab(tabRoute.proposals);
    },
    toList: () => openTab(tabRoute.proposals),
    toProposal: (proposalId: string) => navigation.navigate('ProposalTrack', { proposalId }),
    /** The track screen with its share sheet open — the document's and the versions' *Share*. */
    toShare: (proposalId: string) =>
      navigation.navigate('ProposalTrack', { proposalId, share: '1' }),
    toBuilder: (proposalId: string) => openInside(proposalBuildAddress(proposalId)),
    toDocument: (proposalId: string, version?: number) =>
      navigation.navigate(
        'ProposalDocument',
        version === undefined ? { proposalId } : { proposalId, v: String(version) },
      ),
    toVersions: (proposalId: string) => navigation.navigate('ProposalVersions', { proposalId }),
    toLinks: (proposalId: string) => navigation.navigate('ProposalLinks', { proposalId }),
    toLead,
    /** The lead's page, whose dialler answers a customer who may not be dialled from here. */
    callLead: toLead,
    /** Hands the number to the device's dialler, as Lead Detail's *Call*. */
    dial: (phoneE164: string) => {
      void Linking.openURL(`tel:${phoneE164}`).catch(() => undefined);
    },
    /** The lead, opened on its *Mark won* sheet — a proposal's *Confirm won*. */
    toLeadWon: (leadId: string) => navigation.navigate('LeadDetail', { leadId, won: '1' }),
    toDesign,
    toProject: (projectId: string) => navigation.navigate('ProjectDetail', { projectId }),
    toTaxNumber: () =>
      navigation.navigate('SettingsRow', { segment: SETTINGS_SEGMENT.company_profile }),
    /**
     * The customer's chat with the words typed. The view model hands over only a message with a
     * chat address: where the market names none, it hands the words to `copy` — the share sheet
     * here — and says what became of them (`chatOrCopy`).
     */
    openChat: (message: Pick<ComposedMessage, 'chatUri'>) => {
      if (message.chatUri !== null) openOutside(message.chatUri);
    },
    copy: handOn,
    openFile: openOutside,
  };
}

export type ProposalMoves = ReturnType<typeof useProposalMoves>;

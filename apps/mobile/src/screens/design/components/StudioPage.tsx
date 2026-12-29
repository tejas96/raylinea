import type { ProposalPageOpen } from '@raylinea/contracts';
import { useTurnGivenBack } from '@raylinea/data/react';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { buttonBarHeight, useCoverButtonBar, useLightBarOverMap } from '../../../appearance';
import { styles } from '../styles';
import { StudioWebView } from './StudioWebView';

/**
 * The studio's web view across the whole screen: the map runs under the phone's own bars, and the
 * page keeps its controls clear of them (`insets`). Nothing is painted under the clock's bar or
 * Android's three buttons: they stand on the map, as part of the screen. A page that never asks for the bars (one older than this app) stays inside them, as before.
 */
export function StudioPage({
  designId,
  savedAt,
  asked,
  onLeave,
  onSite,
  onProposal,
  onUnsent,
  leaveAsks,
}: {
  designId: string;
  /** When Site details last saved a change: the studio opens again on the saved site. */
  savedAt: number | undefined;
  /** The step a notice opens the design on; each notice is an ask of its own. */
  asked: { readonly step?: string };
  onLeave: () => void;
  onSite: () => void;
  onProposal: (proposalId: string, page: ProposalPageOpen) => void;
  onUnsent: (unsent: boolean) => void;
  leaveAsks: number;
}) {
  // The person leaves the design here, whatever the page still runs: the next one may change it at once.
  useTurnGivenBack(designId);
  const insets = useSafeAreaInsets();
  const buttons = buttonBarHeight(insets.bottom);
  const [underBars, setUnderBars] = useState(false);
  // The app's band of page colour under the buttons steps aside: the map runs under them.
  useCoverButtonBar(underBars && buttons > 0);
  // The clock's bar stands on the map and its shade: white marks while the map runs under it.
  useLightBarOverMap(underBars);
  const inside = underBars ? null : { paddingTop: insets.top, paddingBottom: insets.bottom };
  return (
    <View style={[styles.studio, inside]}>
      <StudioWebView
        designId={designId}
        savedAt={savedAt}
        asked={asked}
        onLeave={onLeave}
        onSite={onSite}
        onProposal={onProposal}
        onUnderBars={setUnderBars}
        onUnsent={onUnsent}
        leaveAsks={leaveAsks}
      />
    </View>
  );
}

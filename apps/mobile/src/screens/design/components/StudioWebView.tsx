import {
  type ProposalPageOpen,
  readSiteMapMessage,
  WEB_VIEW_BRIDGE_VERSION,
  type WebViewBack,
  type WebViewInsets,
  type WebViewLeaveAsk,
  type WebViewLend,
  type WebViewProposals,
  type WebViewStep,
  webViewAskSchema,
} from '@raylinea/contracts';
import { useLendToken } from '@raylinea/data/react';
import { siteDetailsPageWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { LeadDetailStates, tapHaptic } from '@raylinea/ui';
import { useNavigation } from '@react-navigation/native';
import { useEffect, useInsertionEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { WEB_URL } from '../../../env';
import { useHardwareBack } from '../../shared/use-hardware-back';
import { usePageFiles } from '../hooks/use-page-files';

/**
 * The library types its props as `WebViewProps & P` with `P` defaulting to `undefined`, which
 * leaves no props at all; `object` adds nothing and keeps them (`apps/mobile/CLAUDE.md` Traps).
 */
type StudioView = WebView<object>;

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: 'transparent' },
});

/** The page itself, or a path under it — never a longer host that only starts with its name. */
const ownPage = (url: string): boolean => url === WEB_URL || url.startsWith(`${WEB_URL}/`);

/**
 * The studio on the phone: the web's own studio page in a web view, so the web, iOS
 * and Android show one studio. The page is signed in as this phone's person: when it asks, the
 * phone lends it its short-lived API token in a message — never its session, and never in the
 * page's address. The view loads the web app's pages alone; the page's way back hands the person
 * back to the phone.
 */
export function StudioWebView({
  designId,
  savedAt,
  asked,
  onLeave,
  onSite,
  onProposal,
  onUnderBars,
  onUnsent,
  leaveAsks,
}: {
  designId: string;
  /** When Site details last saved a change; a new one opens the page again. */
  savedAt: number | undefined;
  /** The step a notice opens the design on; each notice is an ask of its own. */
  asked: { readonly step?: string };
  onLeave: () => void;
  /** The page asked to change the site details: the phone opens its own Site details. */
  onSite: () => void;
  /** The person goes on with the design's proposal: its own page opens over the studio. */
  onProposal: (proposalId: string, page: ProposalPageOpen) => void;
  /**
   * Whether the page keeps clear of the phone's bars itself (it asked `insets-needed`): only then
   * may it run under them. A page that failed to load does not: its state stays inside them.
   */
  onUnderBars: (under: boolean) => void;
  /** Whether the page holds work not saved yet (`unsent`); a load starts it over, unsent none. */
  onUnsent: (unsent: boolean) => void;
  /** Each new count: a swipe-back was held for unsent work — the page asks whether to leave. */
  leaveAsks: number;
}) {
  const view = useRef<StudioView>(null);
  // The address stands as long as the view does: a new one would load the page again, unsent work and all.
  const [address] = useState(
    () =>
      `${WEB_URL}/designs/${designId}${asked.step ? `?step=${encodeURIComponent(asked.step)}` : ''}`,
  );
  const lendToken = useLendToken();
  const states = siteDetailsPageWords(useTranslate()).states;
  const frame = useRef<View>(null);
  // The page did not load, or its process was lost: the screen says so and offers to try again.
  const [failed, setFailed] = useState(false);
  // The page said it takes the system back (`back-here`); a load starts it over.
  const takesBack = useRef(false);
  // The page runs under the phone's bars and asked how far they reach (`insets-needed`); a load
  // starts it over. Each change of the bars is sent again.
  const { top, right, bottom, left } = useSafeAreaInsets();
  const wantsInsets = useRef(false);
  const sendInsets = () => {
    const insets: WebViewInsets = {
      v: WEB_VIEW_BRIDGE_VERSION,
      kind: 'insets',
      top,
      right,
      bottom,
      left,
    };
    view.current?.postMessage(JSON.stringify(insets));
  };
  const sendLatest = useRef(sendInsets);
  useInsertionEffect(() => {
    sendLatest.current = sendInsets;
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: a change of any bar is a new message
  useEffect(() => {
    if (wantsInsets.current) sendLatest.current();
  }, [top, right, bottom, left]);
  const files = usePageFiles((answer) => view.current?.postMessage(JSON.stringify(answer)));
  const navigation = useNavigation();
  // Android's back: to the page when it takes it, else out; never while Site details is over it.
  useHardwareBack(() => {
    if (!navigation.isFocused()) return false;
    if (takesBack.current && view.current !== null) {
      const back: WebViewBack = { v: WEB_VIEW_BRIDGE_VERSION, kind: 'back' };
      view.current.postMessage(JSON.stringify(back));
    } else onLeave();
    return true;
  });
  // A swipe-back held for unsent work: the page asks, and says `leave` only on the person's choice.
  const askedFor = useRef(leaveAsks);
  useEffect(() => {
    if (askedFor.current === leaveAsks) return;
    askedFor.current = leaveAsks;
    const ask: WebViewLeaveAsk = { v: WEB_VIEW_BRIDGE_VERSION, kind: 'leave-ask' };
    view.current?.postMessage(JSON.stringify(ask));
  }, [leaveAsks]);
  // A notice of this design opened while it is on the screen: the page takes its step, unsent work and all.
  const lastAsked = useRef(asked);
  useEffect(() => {
    if (lastAsked.current === asked) return;
    lastAsked.current = asked;
    if (asked.step === undefined) return;
    const step: WebViewStep = { v: WEB_VIEW_BRIDGE_VERSION, kind: 'step', step: asked.step };
    view.current?.postMessage(JSON.stringify(step));
  }, [asked]);
  // Back from a save in Site details: the page opens again on the site as it now stands. A way
  // back with nothing saved leaves the page as it was, its picture with it.
  const loadedFor = useRef(savedAt);
  useEffect(() => {
    if (loadedFor.current === savedAt) return;
    loadedFor.current = savedAt;
    view.current?.reload();
  }, [savedAt]);
  // A page that failed to load keeps clear of nothing: its state stands inside the phone's bars.
  // Its unsent work is gone with it: the swipe-back is free again.
  useEffect(() => {
    if (!failed) return;
    onUnderBars(false);
    onUnsent(false);
  }, [failed, onUnderBars, onUnsent]);
  if (failed) {
    return (
      <View ref={frame} style={styles.page}>
        <LeadDetailStates
          read={{ kind: 'failed', retry: () => setFailed(false) }}
          words={states}
          onBackToList={onLeave}
          focusAfter={frame}
        />
      </View>
    );
  }
  return (
    <WebView<object>
      ref={view}
      source={{ uri: address }}
      style={styles.page}
      originWhitelist={[WEB_URL]}
      // iOS asks for each frame's load: only the web app's own pages load in the view.
      onShouldStartLoadWithRequest={(request) =>
        request.isTopFrame === false || ownPage(request.url)
      }
      onMessage={(event) => {
        const asked = readSiteMapMessage(webViewAskSchema, event.nativeEvent.data);
        if (asked === null) return;
        switch (asked.kind) {
          case 'leave':
            onLeave();
            return;
          case 'site':
            onSite();
            return;
          case 'haptic':
            tapHaptic(asked.strength);
            return;
          case 'insets-needed':
            wantsInsets.current = true;
            sendInsets();
            onUnderBars(true);
            return;
          case 'unsent':
            onUnsent(asked.unsent);
            return;
          case 'back-here':
          case 'back-gone':
            takesBack.current = asked.kind === 'back-here';
            return;
          case 'token-needed':
            void lendToken().then((token) => {
              const lend: WebViewLend = { v: WEB_VIEW_BRIDGE_VERSION, kind: 'token', token };
              view.current?.postMessage(JSON.stringify(lend));
            });
            return;
          case 'proposals-needed': {
            const proposals: WebViewProposals = { v: WEB_VIEW_BRIDGE_VERSION, kind: 'proposals' };
            view.current?.postMessage(JSON.stringify(proposals));
            return;
          }
          case 'proposal':
            onProposal(asked.proposalId, asked.page);
            return;
          default:
            // A file leaves the phone's app only for the web app's own page.
            if (ownPage(event.nativeEvent.url)) files.onAsk(asked);
        }
      }}
      onLoadStart={() => {
        takesBack.current = false;
        files.dropAll();
        onUnsent(false);
        // The new page asks for the bars again; the studio stays under them meanwhile, so a reload
        // (back from a saved Site details) never jumps.
        wantsInsets.current = false;
      }}
      onError={() => setFailed(true)}
      onHttpError={(event) => {
        if (ownPage(event.nativeEvent.url)) setFailed(true);
      }}
      onContentProcessDidTerminate={() => setFailed(true)}
      onRenderProcessGone={() => setFailed(true)}
      bounces={false}
      // The page lays itself out under the phone's bars and keeps clear of them by `insets`: iOS
      // adds no inset of its own.
      contentInsetAdjustmentBehavior="never"
      automaticallyAdjustContentInsets={false}
      // iOS lays its own up / down / done bar over the page's sheet above the keyboard: the studio's
      // sheets have their own Done, so the bar only hides it.
      hideKeyboardAccessoryView
      overScrollMode="never"
      setSupportMultipleWindows={false}
      allowsBackForwardNavigationGestures={false}
    />
  );
}

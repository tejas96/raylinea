import type { TranslatedText } from '@raylinea/contracts';
import {
  type SiteDetailsScreen as SiteDetailsView,
  useSiteDetailsScreen,
} from '@raylinea/data/react';
import { siteDetailsPageWords, siteDetailsWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import {
  LeadDetailStates,
  LeaveConfirm,
  ShellAction,
  ShellGlyph,
  SiteDetails,
  type SiteDetailsActs,
  useFormat,
} from '@raylinea/ui';
import { StackActions, type StaticScreenProps, useNavigation } from '@react-navigation/native';
import { useEffect, useInsertionEffect, useRef } from 'react';
import { View } from 'react-native';
import { ShellPage } from '../shell/components/ShellPage';
import { tabRoute } from '../shell/doors';
import { useOpenTab } from '../shell/use-open-tab';
import { sitePinTilesOf } from './components/SitePinTiles';
import { useSiteWays } from './hooks/use-site-ways';
import { styles } from './styles';

/** Site details open at `raylinea://designs/<id>/site` — from *Create design* and from a design's own page. */
type Props = StaticScreenProps<{ designId: string }>;

/** What each control of the form reports, as the screen's hook answers it. */
function actsOf(screen: SiteDetailsView, onCancel: () => void): SiteDetailsActs {
  const { acts } = screen;
  return {
    onName: acts.name,
    onMount: acts.mount,
    onMode: acts.mode,
    onAddress: acts.address,
    onPickPlace: acts.pickPlace,
    onLatitude: acts.latitude,
    onLongitude: acts.longitude,
    onCoordinatesRead: acts.readCoordinates,
    onPaste: acts.paste,
    onPutBack: acts.putBack,
    onArea: acts.area,
    onDistrict: acts.district,
    onOperator: acts.operator,
    onPhase: acts.phase,
    onLoad: acts.load,
    onCancel,
    onStart: screen.start,
  };
}

/**
 * Site details on the phone: a rep at the customer's house confirms the place
 * before drawing — the address the lead already holds is there, the pin is moved to the right
 * roof, and one button starts the design. What is read, decided and saved is
 * `useSiteDetailsScreen`'s, the web's too; the phone's own parts are the ways back, held while a
 * change stands, and the move to the design.
 */
/** "For Anil Sharma · 98765 43210": who the site is for, under the title. */
function forWhoOf(
  page: ReturnType<typeof siteDetailsPageWords>,
  subject: { customerName: string | null; customerPhone: string | null },
  phone: (raw: string) => string,
) {
  return page.forWho(
    subject.customerName,
    subject.customerPhone === null ? null : phone(subject.customerPhone),
  );
}

/** The bar's round way to the lead: out of the design, past its studio. */
function ToLead({ label, leadId }: { label: TranslatedText; leadId: string }) {
  const navigation = useNavigation();
  return (
    <ShellAction
      round
      label={label}
      onClick={() => navigation.dispatch(StackActions.popTo('LeadDetail', { leadId }))}
      icon={<ShellGlyph name="user" size="md" tone="primary" />}
    />
  );
}

export function SiteDetailsScreen({ route }: Props) {
  const { t, locale } = useI18n();
  const format = useFormat();
  const openTab = useOpenTab();
  const { designId } = route.params;
  // The studio, by the page's ways out (`useSiteWays`): a save opens it again on the saved site.
  const toStudio = useRef<(id: string, saved: boolean) => void>(() => undefined);
  const screen = useSiteDetailsScreen(
    designId,
    { formats: format.pack, language: locale },
    { toDesign: (id) => toStudio.current(id, true) },
  );
  const page = siteDetailsPageWords(t);
  const frame = useRef<View>(null);
  const { read } = screen;
  const shown = read.kind === 'ready' ? read.value : null;
  const subject = shown?.detail.subject ?? null;
  const ways = useSiteWays({
    designId,
    started: shown?.started ?? false,
    leadId: subject?.leadId ?? null,
    changed: screen.changed,
    ask: screen.leave.ask,
  });
  useInsertionEffect(() => {
    toStudio.current = ways.toDesign;
  });
  /* A reader without the design grant has nothing to fill here: the design's own page shows the site. */
  const locked = shown !== null && !shown.detail.canEdit;
  useEffect(() => {
    if (locked) toStudio.current(designId, false);
  }, [locked, designId]);
  const summary = subject === null ? null : forWhoOf(page, subject, format.phone);
  return (
    <ShellPage
      inView="leads"
      drillDown={{
        title: page.title,
        ...(summary === null ? {} : { summary }),
        back: page.states.backToList,
        onBack: ways.back,
        ...(shown?.started && subject !== null
          ? { actions: <ToLead label={page.backToLead} leadId={subject.leadId} /> }
          : {}),
        stripless: true,
        searchless: true,
      }}
    >
      <View ref={frame} style={styles.page}>
        {shown === null || locked ? (
          <LeadDetailStates
            read={read.kind === 'ready' ? { kind: 'loading' } : read}
            words={page.states}
            onBackToList={() => openTab(tabRoute.leads)}
            focusAfter={frame}
          />
        ) : (
          <SiteDetails
            room="narrow"
            form={shown.form}
            areas={shown.areas}
            districts={shown.districts}
            operators={shown.operators}
            search={shown.search}
            pinMoved={shown.pinMoved}
            pin={shown.pin}
            map={{
              tiles: sitePinTilesOf(shown.form.pin, screen.acts.movePin, screen.map),
              read: screen.map.read,
              big: screen.map.big,
              onBig: screen.map.open,
              onUse: screen.map.close,
              onBack: screen.map.back,
            }}
            saving={screen.saving}
            failure={screen.failure === null ? null : page.saveFailed(screen.failure)}
            acts={actsOf(screen, ways.cancel)}
            words={siteDetailsWords(t, shown)}
          />
        )}
      </View>
      <LeaveConfirm
        open={screen.leave.asking}
        title={page.leaveTitle}
        body={page.leaveBody}
        discard={page.leaveConfirm}
        keep={page.keepEditing}
        onKeep={screen.leave.stay}
        onLeave={screen.leave.leave}
      />
      <RoofsOffSite ask={screen.roofsOffSite} words={page.roofsOffSite} />
    </ShellPage>
  );
}

/** The pin moved to another site: the same two-answer ask, its destructive answer the move. */
function RoofsOffSite({
  ask,
  words,
}: {
  ask: SiteDetailsView['roofsOffSite'];
  words: ReturnType<typeof siteDetailsPageWords>['roofsOffSite'];
}) {
  return (
    <LeaveConfirm
      open={ask.asking}
      title={words.title}
      body={words.body}
      discard={words.remove}
      keep={words.keep}
      onKeep={ask.keep}
      onLeave={ask.remove}
    />
  );
}

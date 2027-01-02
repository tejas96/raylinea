'use client';
import {
  type SiteDetailsShown,
  type SiteDetailsScreen as SiteDetailsView,
  useSiteDetailsScreen,
} from '@raylinea/data/react';
import { type siteDetailsPageWords, siteDetailsWords, studioCanvasWords } from '@raylinea/i18n';
import { useI18n, useTranslate } from '@raylinea/i18n/react';
import {
  type FocusAfter,
  LeadDetailStates,
  LeaveConfirm,
  SiteDetails,
  type SiteDetailsActs,
  useFormat,
  useOwnWidth,
} from '@raylinea/ui';
import { useGuardedMove, useLeaveGuard } from '@raylinea/ui/web';
import { type ReactNode, useEffect } from 'react';
import { useBackToProposals, useStudioHost } from '../host/studio-host';
import { MovedPlaceAnswer } from './components/MovedPlace';
import { sitePinTilesOf } from './components/SitePinTiles';
import { SITE_DETAILS_WIDE_FROM } from './constants';
import { StudioPageHead } from './StudioPageHead';
import { useStudioMoves } from './use-studio-moves';
import { useStudioSubject } from './use-studio-subject';

import './studio.css';

/** What each control of the form reports, as the screen's hook answers it. */
/** A started design's way out in a narrow room: Proposals when they opened it, else its lead. */
function outOfDesign(
  page: ReturnType<typeof siteDetailsPageWords>,
  fromProposals: boolean,
  toProposals: () => void,
  toLead: () => void,
) {
  return fromProposals
    ? ({ label: page.proposals, glyph: 'document', onOpen: toProposals } as const)
    : ({ label: page.backToLead, glyph: 'user', onOpen: toLead } as const);
}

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
 * Site details on the web: for a rep who starts a design and confirms the place
 * first — the address the lead already holds is there, the pin is moved to the right roof, and one
 * button starts the design. What is read, decided and saved is `useSiteDetailsScreen`'s, the
 * phone's too; the web's own parts are the width, the router and the leave ask.
 */
export function SiteDetailsScreen({
  designId,
  fromProposals: opened = false,
}: {
  designId: string;
  /** *With 3D design* on the Proposals page made it: Cancel returns there. */
  fromProposals?: boolean;
}) {
  const { locale } = useI18n();
  const format = useFormat();
  const moves = useStudioMoves();
  const fromProposals = useBackToProposals(opened);
  const guarded = useGuardedMove();
  const screen = useSiteDetailsScreen(
    designId,
    { formats: format.pack, language: locale },
    { toDesign: (id) => moves.toDesign(id, fromProposals) },
  );
  useLeaveGuard(screen.changed, screen.leave.ask);
  const [room, width] = useOwnWidth<HTMLDivElement>();
  const wide = width !== null && width >= SITE_DETAILS_WIDE_FROM;
  const { read } = screen;
  const shown = read.kind === 'ready' ? read.value : null;
  const { page, lead, summary } = useStudioSubject(shown?.detail.subject ?? null);
  /* A reader without the design grant has nothing to fill here: the design's own page shows the site. */
  const locked = shown !== null && !shown.detail.canEdit;
  const { toDesign } = moves;
  useEffect(() => {
    if (locked) toDesign(designId, fromProposals);
  }, [locked, toDesign, designId, fromProposals]);
  const toLead = () => {
    if (shown !== null) guarded(() => moves.toLead(shown.detail.subject.leadId));
  };
  /* A started design's form opened in the studio's place: Cancel opens the studio again. */
  const cancel = shown?.started
    ? () => guarded(() => toDesign(designId, fromProposals))
    : fromProposals
      ? () => guarded(moves.toProposals)
      : toLead;
  const canvas = studioCanvasWords(useTranslate());
  const head = (
    <StudioPageHead
      wide={wide}
      label={page.trail}
      leads={page.leads}
      lead={lead}
      title={page.title}
      summary={summary}
      onLeads={() => guarded(moves.toLeads)}
      onLead={toLead}
      only={
        fromProposals ? { label: page.proposals, onOpen: () => guarded(moves.toProposals) } : null
      }
      design={
        shown?.started
          ? {
              label: canvas.designName(shown.detail.site.name, shown.detail.design.ordinal),
              onOpen: cancel,
            }
          : null
      }
      out={
        shown?.started
          ? outOfDesign(page, fromProposals, () => guarded(moves.toProposals), toLead)
          : null
      }
    />
  );
  return (
    <div ref={room} tabIndex={-1} className="hg-shell-page hg-focus-target hg-studio-page">
      {read.kind === 'ready' && !locked ? (
        <SiteDetailsForm
          screen={screen}
          shown={read.value}
          wide={wide}
          head={head}
          page={room}
          onCancel={cancel}
        />
      ) : (
        <>
          {head}
          <LeadDetailStates
            read={read.kind === 'ready' ? { kind: 'loading' } : read}
            words={page.states}
            onBackToList={moves.toLeads}
            focusAfter={room}
          />
        </>
      )}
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
    </div>
  );
}

/** The form once its design is read, with the web's live map under its pin where a browser key is set. */
function SiteDetailsForm({
  screen,
  shown,
  wide,
  head,
  page: focusAfter,
  onCancel,
}: {
  screen: SiteDetailsView;
  shown: SiteDetailsShown;
  wide: boolean;
  /** The page's head, drawn on the form's own column. */
  head: ReactNode;
  /** The page's frame: where focus goes when a part of the head leaves. */
  page: FocusAfter;
  onCancel: () => void;
}) {
  const t = useTranslate();
  const { mapsKey } = useStudioHost();
  const { page } = useStudioSubject(null);
  return (
    <SiteDetails
      room={wide ? 'wide' : 'narrow'}
      head={
        <>
          {head}
          {shown.placeMoved ? (
            <MovedPlaceAnswer
              saving={screen.saving}
              onUse={screen.acts.toNewPlace}
              onKeep={screen.acts.keepPlace}
              focusAfter={focusAfter}
            />
          ) : null}
        </>
      }
      form={shown.form}
      areas={shown.areas}
      districts={shown.districts}
      operators={shown.operators}
      search={shown.search}
      pinMoved={shown.pinMoved}
      pin={shown.pin}
      map={{
        tiles: sitePinTilesOf(shown.form.pin, screen.acts.movePin, screen.map, mapsKey),
        read: screen.map.read,
        big: screen.map.big,
        onBig: screen.map.open,
        onUse: screen.map.close,
        onBack: screen.map.back,
      }}
      saving={screen.saving}
      failure={screen.failure === null ? null : page.saveFailed(screen.failure)}
      acts={actsOf(screen, onCancel)}
      words={siteDetailsWords(t, shown)}
    />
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

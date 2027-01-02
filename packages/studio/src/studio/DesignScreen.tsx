'use client';
import type { DesignDetail } from '@raylinea/contracts';
import { leadToOpen, useLeaveAsk, useStableMoves } from '@raylinea/data/react';
import { SiteReaderProvider, useStudioScreen } from '@raylinea/data/react/studio';
import { designPageWords, siteDetailsPageWords, studioCanvasWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import {
  Button,
  LeadDetailStates,
  LeaveConfirm,
  StateRegion,
  useFormat,
  useOwnWidth,
} from '@raylinea/ui';
import { useGuardedMove, useLeaveGuard } from '@raylinea/ui/web';
import { useEffect, useMemo, useRef, useState } from 'react';
import { keptChange, keptStep } from '../host/kept-for';
import { useBackToProposals } from '../host/studio-host';
import { inPhoneWebView, leaveToPhone, siteToPhone } from '../host/web-view-host';
import { MovedPlaceAsk } from './components/MovedPlace';
import { StudioCanvas } from './components/StudioCanvas';
import { StudioMoving } from './components/StudioMoving';
import { livesIn3d, SITE_DETAILS_WIDE_FROM } from './constants';
import { usePageGone } from './hooks/use-page-gone';
import { usePhoneBack, usePhoneStep, usePhoneSwipe } from './hooks/use-phone-back';
import { useFilesLeave } from './hooks/use-phone-files';
import { usePhoneInsets } from './hooks/use-phone-insets';
import { StudioPageHead } from './StudioPageHead';
import { type StudioMoves, useStudioMoves } from './use-studio-moves';
import { useStudioSubject } from './use-studio-subject';

import './studio.css';
import './studio-canvas.css';
import './studio-steps.css';
import './studio-save.css';
import './studio-units.css';
import './studio-picture.css';
import './studio-roof.css';
import './studio-roof-sides.css';
import './studio-roof-controls.css';
import './studio-roof-lines.css';
import './studio-roofs.css';
import './studio-roofs-tree.css';
import './studio-material.css';
import './studio-length.css';
import './studio-measure.css';
import './studio-height.css';
import { warmSteelReader, warmWiringReader, workerSiteReaders } from './hooks/use-site-reader';
import './studio-sheet.css';
import './studio-motion.css';
import './studio-tools.css';
import './studio-credit.css';
import './studio-foot-note.css';
import './studio-view.css';
import './studio-objects.css';
import './studio-objects-copies.css';
import './studio-objects-list.css';
import './studio-panels.css';
import './studio-panels-pill.css';
import './studio-panels-card.css';
import './studio-panels-said.css';
import './studio-panels-tiles.css';
import './studio-panels-low.css';
import './studio-panels-change.css';
import './studio-panels-many.css';
import './studio-panels-add.css';
import './studio-panels-safety.css';
import './studio-steel.css';
import './studio-steel-card.css';
import './studio-steel-change.css';
import './studio-steel-roofs.css';
import './studio-steel-taps.css';
import './studio-steel-bar.css';
import './studio-steel-bar-phone.css';
import './studio-steel-marks.css';
import './studio-steel-field.css';
import './studio-steel-part.css';
import './studio-steel-hand.css';
import './studio-steel-walks.css';
import './studio-steel-walk-bars.css';
import './studio-steel-follow.css';
import './studio-steel-views.css';
import './studio-steel-figures.css';
import './studio-wiring.css';
import './studio-wiring-marks.css';
import './studio-wiring-bar.css';
import './studio-wiring-card.css';
import './studio-wiring-choice.css';
import './studio-wiring-string.css';
import './studio-wiring-box.css';
import './studio-weather.css';
import './studio-weather-facts.css';
import './studio-rows.css';
import './studio-row-numbers.css';
import './studio-touch.css';
import './studio-panel-picker.css';
import './studio-panel-numbers.css';
import './studio-sun.css';
import './studio-time-shade.css';
import './studio-time-strip.css';
import './studio-sun-chart.css';
import './studio-focus.css';
import './studio-tool-name.css';
import './studio-lidar.css';
import './studio-lidar-pins.css';
import './studio-lidar-rows.css';
import './studio-lidar-compare.css';
import './studio-lidar-sheet.css';
import './studio-line-up.css';
import './studio-road.css';
import './studio-road-marks.css';
import './studio-road-size.css';
import './studio-road-sun.css';
import './studio-result.css';
import './studio-energy.css';
import './studio-energy-losses.css';
import './studio-bom.css';
import './studio-result-side.css';
import './studio-drawings.css';
import './studio-approval.css';
import './studio-approval-signs.css';
import './studio-after-build.css';
import './studio-programs.css';
import './studio-bom-list.css';
import './studio-bom-card.css';
import './studio-bom-money.css';
import './studio-bom-papers.css';
import './studio-paper-set.css';
import './studio-paper.css';
import './studio-customer.css';
import './studio-proposal.css';

interface Props {
  readonly designId: string;
  /** The Proposals page opened it: the way back returns there. */
  readonly fromProposals?: boolean;
  /** The step its address asks for. */
  readonly asked?: string | null;
}

/**
 * One design's own page: the studio. It opens on the site in the flat
 * top view on its picture, with the pin; a design whose site has no place yet asks for Site details first.
 * Inside the phone app's web view the way back hands the person back to the phone.
 */
export function DesignScreen(props: Props) {
  // Each drawn roof is read on the height map in a Web Worker. Keyed by the
  // design: another design opened in place starts with none of this one's state.
  return (
    <SiteReaderProvider value={workerSiteReaders}>
      <DesignStudio key={props.designId} {...props} />
    </SiteReaderProvider>
  );
}

function DesignStudio({ designId, fromProposals: opened = false, asked = null }: Props) {
  const fromProposals = useBackToProposals(opened);
  const t = useTranslate();
  // The same words while the language stays: a part kept from rendering by its props is not
  // drawn again for words that did not change.
  const words = useMemo(() => studioCanvasWords(t), [t]);
  const moves = useStudioMoves();
  const format = useFormat();
  // Back from Site details the design opens on the step they were opened from.
  const [leftAt] = useState(() => keptStep.read(designId));
  const studio = useStudioScreen(designId, format.pack, { keeper: keptChange, leftAt, asked });
  // On the phone the page still stands behind Site details: the step held goes once another is in hand.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the step is what it runs for
  useEffect(() => keptStep.drop(), [studio.step]);
  // Each maker's worker loads in the step before its own, so its first answer waits only for its maths.
  // The Result step counts what both made.
  const steelNext = studio.step === 'panels' || livesIn3d(studio.step);
  const wiringNext = livesIn3d(studio.step);
  useEffect(() => {
    if (steelNext) warmSteelReader();
    if (wiringNext) warmWiringReader();
  }, [steelNext, wiringNext]);
  const frame = useRef<HTMLDivElement>(null);
  const { read } = studio;
  const page = siteDetailsPageWords(t);
  // A change still waiting to be sent is lost on leaving: every way out and the tab's close ask first.
  const leave = useLeaveAsk(() => studio.result.moves.letGo());
  useLeaveGuard(studio.unsent, leave.ask, studio.unsent);
  const leaveBy = useGuardedMove();
  const back = () => {
    leaveBy(() => {
      if (inPhoneWebView()) leaveToPhone();
      else if (fromProposals) moves.toProposals();
      else if (read.kind !== 'ready') moves.toLeads();
      else outOf(read.value.subject, moves);
    });
  };
  usePageGone(studio.moves);
  // Inside the phone app the studio runs under the phone's bars, its controls clear of them.
  usePhoneInsets();
  // Whether that app saves files is asked now: the BOM's buttons need the answer as it opens.
  useFilesLeave();
  // The phone's system back: the leave ask closes first, then what is open; then the way back.
  usePhoneBack(() => {
    if (leave.asking) leave.stay();
    else if (!studio.moves.back()) back();
  });
  // The iPhone's swipe-back: over what stands open in the Result step it closes that; while a change is
  // not saved it is the same ask as the way back.
  const { result } = studio;
  usePhoneSwipe(studio.unsent || result.footOpen, () => {
    if (!result.moves.back()) back();
  });
  // A notice of this design, opened over it: its step, and the signs as they stand now.
  usePhoneStep((step) => {
    const place = studio.rail.find((each) => each.step === step);
    if (place?.lock === null && place.opens !== null) studio.moves.toStep(place.opens);
    result.approval.moves.readAgain();
  });
  // The way back and to Site details, made once: the canvas's parts keep them across renders.
  const ways = useStableMoves({
    toLead: back,
    toSite: () => {
      leaveBy(() => {
        keptStep.keep(designId, studio.step);
        if (inPhoneWebView()) siteToPhone();
        else moves.swapToSiteDetails(designId, fromProposals);
      });
    },
  });
  if (read.kind !== 'ready') {
    return (
      <div ref={frame} tabIndex={-1} className="hg-shell-page hg-focus-target hg-studio-page">
        <LeadDetailStates read={read} words={page.states} onBackToList={back} focusAfter={frame} />
      </div>
    );
  }
  const detail = read.value;
  if (detail.site.pin === null) {
    return <SiteFirst detail={detail} moves={moves} fromProposals={fromProposals} />;
  }
  return (
    <>
      <StudioMoving studio={studio}>
        <StudioCanvas
          studio={studio}
          words={words}
          onBack={ways.toLead}
          onSite={detail.canEdit ? ways.toSite : null}
        />
      </StudioMoving>
      <MovedPlaceAsk detail={detail} onSite={ways.toSite} />
      <LeaveConfirm
        open={leave.asking}
        title={page.leaveTitle}
        body={words.leaveUnsaved}
        discard={page.leaveConfirm}
        keep={page.keepEditing}
        onKeep={leave.stay}
        onLeave={leave.leave}
      />
    </>
  );
}

/** The way out of a design: its lead, or home for a reader who opens the design and not its lead. */
function outOf(subject: DesignDetail['subject'], moves: StudioMoves) {
  const lead = leadToOpen(subject);
  if (lead === null) moves.toHome();
  else moves.toLead(lead);
}

/**
 * A design whose site has no place yet: the studio has nothing to open on. The page names the
 * design and who it is for, says what comes next, and leads to Site details first.
 */
function SiteFirst({
  detail,
  moves,
  fromProposals,
}: {
  detail: DesignDetail;
  moves: StudioMoves;
  fromProposals: boolean;
}) {
  const words = designPageWords(useTranslate());
  const [room, width] = useOwnWidth<HTMLDivElement>();
  const { page, lead, summary } = useStudioSubject(detail.subject);
  const { design, subject } = detail;
  const home = leadToOpen(subject) === null ? { label: page.home, onOpen: moves.toHome } : null;
  return (
    <div ref={room} tabIndex={-1} className="hg-shell-page hg-focus-target hg-studio-page">
      <StudioPageHead
        wide={width !== null && width >= SITE_DETAILS_WIDE_FROM}
        label={page.trail}
        leads={page.leads}
        lead={lead}
        title={words.named(design.ordinal)}
        summary={summary}
        onLeads={moves.toLeads}
        onLead={() => outOf(subject, moves)}
        only={fromProposals ? { label: page.proposals, onOpen: moves.toProposals } : home}
      />
      <StateRegion
        glyph="solar-panel"
        scene="settle"
        title={words.holdingTitle}
        message={words.needsSite}
        action={
          detail.canEdit ? (
            <Button
              variant="secondary"
              size="lg"
              onClick={() => moves.toSiteDetails(design.id, fromProposals)}
            >
              {words.editSite}
            </Button>
          ) : (
            <Button variant="secondary" size="lg" onClick={() => outOf(subject, moves)}>
              {home === null ? words.backToLead : words.goToHome}
            </Button>
          )
        }
      />
    </div>
  );
}

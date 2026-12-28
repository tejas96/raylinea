'use client';
import {
  type FormatPack,
  groundRoofHeightM,
  LIDAR_START,
  lidarHoldsFoot,
  lidarHoldsStrip,
  lidarViewAfter,
  lineUpJobOf,
  OPENING_VIEW,
  roadViewHasPlace,
  roofsWithSheet,
  type StudioView,
  viewsOffered,
} from '@raylinea/domain';
import { useMemo, useReducer, useRef, useState } from 'react';
import type { StudioHeld } from './kept-change';
import { lidarScanWaits } from './lidar-view';
import { planOutlinesOf } from './own-picture-view';
import { drawnStampOf } from './plain-sky';
import { roofOpenerOf } from './roof-opener';
import { closingOf, lineActsOf, roofPlaceMoves } from './roof-place-moves';
import type { RoofModelSeen } from './roof-scene-view';
import { roofViewIn } from './roof-step-view-of';
import { useBesideBom, useBesideWiring, useSameData } from './same-data';
import { arrivalOf, framedWithCard, useSizeCardOpens } from './size-card';
import { useStableMoves } from './stable-moves';
import { framedForFaces, studioFacesMoves } from './studio-faces-moves';
import { useHeldView } from './studio-held-view';
import { unclearReadsOf, useModelDrawn } from './studio-model-drawn';
import { skyFactsOf, stampOf } from './studio-picture';
import { isUnsent } from './studio-save-queue';
import { useStudioFocus } from './studio-screen-focus';
import { useStudioScreenMoves } from './studio-screen-moves';
import type { StudioScreen } from './studio-screen-view';
import { areaInHand, jobIn, undoRedoMoves, useUndoRedo, useUndoSlots } from './studio-undo-back';
import { allClosed, drawOf, pictureUpdatedFor, seeOf, useStudioChanges } from './studio-views';
import { useStudioPicture } from './use-design-picture';
import { useDrawnRead } from './use-design-screen';
import { useLaterSteps } from './use-later-steps';
import { useLidar } from './use-lidar';
import { useLidarCuts } from './use-lidar-cuts';
import { useLineUpSheet } from './use-line-up-sheet';
import { useLostChange, useToldIfLost } from './use-lost-change';
import { useOwnPictureScreen } from './use-own-picture-screen';
import { useRoadView } from './use-road-view';
import { useRoofStep } from './use-roof-step';
import { useRoofsPanel } from './use-roofs-panel';
import { useSession } from './use-session';
import { useSiteHeights } from './use-site-heights';
import { useStepInHand } from './use-step-in-hand';
import { useStudioOpening } from './use-studio-opening';
import { useStudioSheet } from './use-studio-sheet';
import { useStudioStairs } from './use-studio-stairs';
import { useSunBar, viewSetterOf } from './use-sun-bar';
import { useSunShade } from './use-sun-shade';
import { useWiringLost } from './use-wiring-lost';

/**
 * The studio's canvas: the design, its document and the sky picture under it; each
 * change saved the moment it is made, one editor at a time, Undo and Redo through every change
 * since the design opened; the reader's metres or feet.
 */
export function useStudioScreen(
  designId: string,
  formats: FormatPack,
  { keeper, ...held }: StudioHeld,
): StudioScreen {
  const session = useSession();
  const { read, ready, opened, opening, page, editing, editable } = useStudioOpening(
    designId,
    formats,
    keeper,
  );
  const { documentQuery, history, latest, setHistory, saving, queue, facts, wiringRules } = opening;
  const [pictureSeen, setPictureSeen] = useState(false);
  const [view, setView] = useState<StudioView>(OPENING_VIEW);
  const units = session.user?.unitPreference ?? 'metric';
  const [seen3d, setSeen3d] = useState(false);
  const [picturesOpen, setPicturesOpen] = useState(false);
  const pin = opened === null ? null : opened.site.pin;

  const document = useBesideBom(history?.present ?? null);
  const made = history?.past.length ?? 0; // how many changes the design holds
  const steps = useStepInHand(document, held);
  const changes = useStudioChanges(
    ...([editable, latest, setHistory, queue, facts, wiringRules, opened, steps.madeIn] as const),
  );
  const { change, system, full, setFull, closeFull, steelAsk } = changes;
  const lostChange = useLostChange({
    ...{ designId, keeper, holder: opening.holder, stored: documentQuery.data },
    ...{ history, latest, editing },
    ...{ madeIn: steps.madeIn, write: system },
  });
  /** The views and the rail wait for a roof that stands. */
  const roofClosed = (document?.roofs.length ?? 0) > 0;
  const views = useMemo(() => viewsOffered(roofClosed), [roofClosed]);

  const [lidarView, lidarAct] = useReducer(lidarViewAfter, LIDAR_START); // this opening's
  const site = useSiteHeights({
    ...{ ...opening, designId, ready, facts, change, system, pin, editable, steps, lidarView },
  });
  const { sky, picture } = useStudioPicture(designId, document, opening, site.photoWaits);
  const stamp = drawnStampOf(stampOf(picture), opening.plainSky.stamp, document, site.automatic);
  const own = useOwnPictureScreen({ designId, document, picture, latest, change, editable, stamp });
  const lineUp = useLineUpSheet({ ...opening, document, change, editing, picture, view, site });
  const sun = useSunBar({ pin, read: site.read, zone: formats.timeZone });
  const toView = viewSetterOf(setView, sun.moves.closeSun);
  const roof = useRoofStep({
    document,
    latest,
    change,
    changes: made,
    editable,
    units,
    picture,
    stamp,
    helpersOff: session.user?.studioHelpersOff ?? [],
    setHelpersOff: (off) => void session.setStudioPicks({ studioHelpersOff: off }),
    helpersRefused: session.refusedPreferences.includes('studio'),
    startHeightM: groundRoofHeightM(formats),
    facts,
    typedStart: { length: formats.typedRoofLengthM, width: formats.typedRoofWidthM },
    planOutlines: planOutlinesOf(own.view.plan),
    closingOf: closingOf(facts, opened?.subject.siteRoof, pin),
    lineActsOf: lineActsOf(facts, pin),
  });
  const { step, act } = roof;
  const { roofStep } = roof.view;

  useSizeCardOpens(arrivalOf(document, picture, editing, editable, view), roof.moves.typeSize);
  // A tap reads the model drawn, which is built after the sheet: it is read when the tap comes.
  const seen = useRef<RoofModelSeen['hitAt']>(() => null);
  const sheet = useStudioSheet({
    ...{ document, latest, change, act, editable, facts, units },
    dataHeightOf: site.heightOf,
    hitAt: (at, beside, open) => seen.current(at, beside, open),
  });
  const { roofSheet } = sheet.state;
  const shade = useSunShade({
    ...{ document, roofSheet, site, pin, heights: roof.view.heights },
    date: sun.view.sunBar.view?.date ?? null,
  });
  const lidar = useLidar({
    ...{ designId, history, latest, change, system, editable, facts, site },
    view: lidarView,
    dispatch: lidarAct,
    heights: roof.view.heights,
    sheet: roofSheet,
    ...{ openRoof: sheet.moves.openRoof, closeRoof: sheet.moves.closeRoof },
    undo: () => undoRedo.undo(),
    see: (to) => see(to),
    ...{ topView: view === 'top', step: steps.step },
    held: roof.view.shown,
    sun: { open: sun.view.sunBar.view !== null, ...sun.moves },
    closeOpen: () => allClosed(panel, sheet),
    opened: () => objects.screen.moves.lidarOpened(),
    hitAt: (at, beside) => seen.current(at, beside, null)?.roof ?? null,
    magnet: roof.magnetNow,
  });
  const shown = useBesideWiring(lidar.shown);
  const stairs = useStudioStairs({
    ...{ latest, change, editable, magnetOn: roof.magnetNow },
    // Outside: the sheet closes and its roof is let go, so the bar asks for the edge and the next
    // tap on one, in the top view, places the stairs.
    toTop: () => {
      if (!sheet.moves.done()) return false;
      act({ kind: 'let_go' });
      toView('top');
      return true;
    },
  });
  const unclear = useMemo(
    () => unclearReadsOf(site.reads, site.roofsOff),
    [site.reads, site.roofsOff],
  );
  const { model, stairsMoment, roofNames } = useModelDrawn({
    ...{ shown, facts, pin, sheet, stairs, seen, units, unclear, grounds: lidar.grounds },
    unchanged: made === 0,
  });
  const here = roadViewHasPlace(view, lidarView.on);
  const road = useRoadView({ document, latest, change, editable, here, picture, pin, site, model });
  const draw = drawOf(sheet, toView, lidarAct, roof.moves);
  const place = roofPlaceMoves({ latest, step, act, facts });
  const { objects, panels, steel, wiring, result, measure, toStep, rail, ...later } = useLaterSteps(
    {
      ...{ designId, formats, opened, document, latest, change, editable, site, pin, shown, facts },
      ...{ units, designFull: full, setFull, closeFull, scene: model.scene, steps, lidarAct, view },
      ...{ history, system, toRoof: draw, queue, saving, lidar, readAgain: opening.readAgain },
      ...{ sunOpen: sun.view.sunBar.view !== null, lidarOn: lidarView.on, scan: lidar.screen.scan },
      ...{ see: (to) => see(to), roofsWaiting: model.roofList.waiting, asking: steelAsk !== null },
      roofStep: () => ({ act, panel, sheet, keepLength: roof.keepLength }),
      openRoof: roofOpenerOf({ latest, roof: roof.moves, place, sheet }),
    },
  );
  useToldIfLost(opening.holder, result.unsent);
  const numbers = roof.numbersNow(roofSheet, sheet.state.sheetPart, later.numberHolder);
  const skyFacts = useMemo(() => skyFactsOf(opening.plainSky.read), [opening.plainSky.read]);
  const faces = studioFacesMoves({
    ...{ latest, change, editable, step, act, closeSheet: sheet.moves.done, sheet: roofSheet },
    ...{ toTop: () => toView('top'), startFaces: roof.startFaces, here: steps.step },
    pickShape: sheet.moves.pickShape,
  });
  const panel = useRoofsPanel({
    ...{ document, facts, act, draw, sheet: roofSheet, bar: roof.view.bar },
    heights: roof.view.heights,
    drawing: roofStep.kind === 'drawing',
    ...{ stopDrawing: roof.moves.cancel, openSheet: sheet.moves.openRoof },
    ...{ closeSheet: sheet.moves.done, copyRoof: place.copyRoof, deleteRoof: place.deleteRoofAt },
  });

  const slots = useSameData(useUndoSlots(editable, steps.withPanels, roofStep, history));
  const inHand = [sheet, own.moves, areaInHand(panels.screen)];
  const undoRedo = undoRedoMoves({ inHand, step, act, latest, steps, walk: faces.walk });
  // A view that waits for a roof is not taken, whoever asks for it.
  const see = seeOf({ steps, views, step, act, sheet, setView: toView, setSeen3d, lidarAct });
  const moves = useStudioScreenMoves({
    ...{ roof, sheet, place, panel, stairs, sun, numbers, latest, change, faces, undoRedo, lidar },
    ...{ session, documentQuery, queue, page, see, draw, step, act, roofSheet, road, closeFull },
    ...{ setPictureSeen, picturesOpen, setPicturesOpen, lineUp, view, own },
    ...{ steps, toStep, stepBack: later.stepBack, tripBack: later.tripBack, steelAsk },
    panelsOpen: later.footOpen || steelAsk !== null,
    measure: measure.screen,
  });
  const roofsOpen = panel.view.panel.open === 'roofs' || panel.view.panel.open === 'picker';
  const sheetOpen = roofSheet !== null;
  const lining = lineUpJobOf(lineUp.sheet);
  const focus = useStudioFocus({
    ...{ job: roof.view.job, view, canEdit: editable, hasRoof: roofClosed, saving, slots },
    open: {
      roofs: roofsOpen,
      sheet: sheetOpen,
      picture: own.view.cardOpen,
      menu: picturesOpen,
      lining,
    },
    ...{ lidar: lidarView.on, sunOpen: sun.view.sunBar.view !== null, road: road.focus },
    sunHeld: lidarHoldsStrip(lidarView),
    lidarFoot: lidarHoldsFoot(lidarView, lidarScanWaits(lidar.screen.scan)),
    ...{ step: steps.step, objectsLengths: objects.screen.state.lengths },
    panelsFoot: later.footOpen || steelAsk !== null,
    ...{ panelsBeside: panels.screen.besideOpen, measuring: measure.screen.on },
  });
  // A roof half drawn, or its size card, waits for the Roof step: no other step frames it.
  const job = jobIn(steps.step, roofStep);
  const roofView = roofViewIn(roof.view, steps.step);
  const asked = useWiringLost(
    ...([steelAsk, panels.drawn, wiring.drawn, model.scene, panels.screen] as const),
    later.said.boxInWay,
  );
  const heldView = useHeldView(lidar.fit, job, panel.view.panel, sheetOpen, later.objectsInHand);
  return {
    read: useDrawnRead(read, documentQuery, document !== null),
    document,
    // As the ground shows it: a held Turn slider turns your picture before it is kept.
    picture: own.picture,
    refuseGround: opening.refuseGround,
    own: own.view,
    ownMoves: useStableMoves(own.moves),
    pictureUpdated: !pictureSeen && pictureUpdatedFor(document, sky, picture),
    skyFacts,
    site,
    lineUp,
    road,
    step: steps.step,
    ...{ objects: objects.screen, objectsDrawn: objects.drawn },
    ...{ panels: panels.screen, wiring: wiring.screen, result, ...asked },
    ...{ steel: steel.screen, steelDrawn: steel.drawn },
    ...{ measure: measure.screen, measureDrawn: measure.drawn, lidar: lidar.screen },
    lidarCuts: useLidarCuts(shown, model.scene, site, objects.drawn, lidar.screen),
    ...shade,
    editing,
    saving,
    lostChange,
    ...{ designFull: full, steelAsk, ...later.said, pointing: later.pointing },
    unsent: result.unsent || isUnsent(saving),
    units,
    rail,
    view,
    ...roofView,
    shown,
    ...sheet.state,
    ...model,
    ...stairs.view,
    stairsMoment,
    ...panel.view,
    numberEntry: numbers.numberEntry,
    ...roofsWithSheet(
      roof.view.heights,
      framedWithCard(framedForFaces(lidar.fit, document, job), document, roofView.sizeCard),
      roofSheet,
      document,
      model.scene.levels,
    ),
    offer3d: roofClosed && !seen3d,
    heldView,
    roofNames,
    picturesOpen,
    ...sun.view,
    ...useUndoRedo(editable, roofStep, history, steps.step, areaInHand(panels.screen).waits),
    focus,
    moves,
  };
}

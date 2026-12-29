'use client';
import { type FootHolder, roofsTopM, type StudioScreen, useRoadSight } from '@raylinea/data/react';
import type { CameraAsk } from '@raylinea/domain';
import { type RefObject, useEffect, useMemo } from 'react';
import type { GroundBox, SceneFit } from '../components/camera-poses';
import type { CameraAsked, CameraFrame, FrameKept } from '../components/camera-reveal';
import { panelFrames } from '../components/canvas-foot';
import type { StudioDrive } from '../components/StudioCameraRig';
import { livesIn3d } from '../constants';
import { useApprovalFrame, useApprovalRoom } from './use-approval-frame';
import { useCardKept } from './use-card-kept';
import { REST, useCardRoom } from './use-card-room';
import { useCheckFrame } from './use-check-frame';
import type { ChromeRoom } from './use-chrome-room';
import { useFacesFrame } from './use-faces-frame';
import { useNewestFrame, useSheetFraming } from './use-newest-frame';
import type { OwnView } from './use-own-view';
import { usePanelsFrame } from './use-panels-frame';
import { useRoofTops } from './use-roof-tops';
import { type RowFrame, useCloseRowKept, useRowFrame } from './use-row-frame';
import { useSideReveal } from './use-side-reveal';
import { useSteelCardBack, useSteelChangeStood, useSteelViewKept } from './use-steel-card-back';
import { steelKeepsOne, useSteelFrames } from './use-steel-frames';
import { useSteelPartReveal } from './use-steel-part-reveal';
import type { SteelTapFrame } from './use-steel-tap-frame';
import { useFrameFit } from './use-studio-slices';
import { useThingReveal } from './use-thing-reveal';
import { useWayUpReveal } from './use-way-up-reveal';
import {
  useWiringFrames,
  useWiringThingReveal,
  useWiringViewKept,
  wiredFitOf,
  wiredFrameOf,
  wiringKeepsOne,
} from './use-wiring-frames';

/**
 * What the canvas asks the camera to frame (`StudioCanvas`): a roof that closes is framed in the
 * room between the bars, with the camera kept in the top view, where its lengths are set next; a
 * roof's sheet, Roofs or the picker frames the roofs above it; the size card frames its rectangle
 * once; a landing frames its own box; the road view in 3D frames the house with the photo's
 * camera, and Check one by one each thing it goes to, for the camera alone (`rigFit`): the sun's
 * path and the roofs' picture keep the roofs' own `fit`. The newest ask wins. Each says what it is
 * (`CameraAsk`): once the view is the person's own, one that only makes room never changes its zoom.
 */
export function useCanvasFrame(
  studio: StudioScreen,
  footHolder: FootHolder,
  room: ChromeRoom,
  frame: RefObject<HTMLElement | null>,
  drive: RefObject<StudioDrive | null>,
  ownView: OwnView,
) {
  const { roofStep } = studio;
  const card = cardAt(studio, footHolder);
  const free = useCardRoom(room, card, card === 'string');
  // Past the Roof step the camera looks at what stands on the roofs.
  const later = studio.step !== 'roof';
  const said = roofStep.kind === 'idle' ? roofStep.said : null;
  // A roof's sheet, Roofs or the picker frames the roofs above it.
  const panelUp = panelFrames(footHolder, studio);
  const sheetFraming = useSheetFraming(panelUp, studio.sheetFrame, free.bottom);
  const closed = said?.kind === 'closed' ? said : null;
  // The size card opening frames its rectangle with the roofs, once: sliding then never moves the map.
  const typing = roofStep.kind === 'typing';
  const typingFrame = useMemo(() => (typing ? {} : null), [typing]);
  // Left with no roof placed (Esc, ×), the size card gives the map back as it was before it framed its
  // rectangle. A step change takes the camera on to its own view: the card's old place is never flown back to.
  const sizeKept = useCardKept(typingFrame, said?.kind === 'placed' || later);
  // The newest ask for a frame: a landing's own box is framed only while the landing is it.
  const facesFrame = useFacesFrame(roofStep, free);
  const sight = useRoadSight(studio.road, studio.view);
  const check = useCheckFrame(studio);
  const rowClose = useRowFrame(studio, drive, free, ownView);
  // A row the camera came close to gives the view back as it is let go.
  const rowKept = useCloseRowKept(rowClose, ownView);
  const thing = useThingReveal(studio, frame, free.bottom);
  const side = useSideReveal(studio, free);
  const steelPart = useSteelPartReveal(studio, frame, free);
  const steelFrames = useSteelFrames(studio);
  const changeStood = useSteelChangeStood(studio);
  const cardBack = useSteelCardBack(studio, ownView, changeStood);
  const steelKept = useSteelViewKept(studio, ownView, changeStood);
  const wiring = useWiringFrames(studio);
  const wiringThing = useWiringThingReveal(studio);
  const wiringKept = useWiringViewKept(studio, wiring, ownView);
  const approval = useApprovalFrame(studio, free.bottom);
  const approvalRoom = useApprovalRoom(studio, free.end);
  const { inPanels, whole, inRows } = rowsStepOf(studio.step);
  // What covers the house has nothing framed for it.
  const panelsOpen = footHolder === 'panels' && !studio.result.covers;
  const onOne = keepsOne(studio);
  const aimM = aimHeightOf(studio, later, inRows);
  const wayUp = useWayUpReveal(studio.panels, aimM, free.bottom);
  const pages = card === REST ? null : card;
  const panels = usePanelsFrame(inRows, panelsOpen, pages, onOne, free, ownView, {
    givesBack: steelKept.keep !== null || wiringKept.keep !== null,
  });
  const asks = [
    askOf('room', sheetFraming),
    askOf('goes', typingFrame),
    panels,
    facesFrame,
    askOf('room', closed),
    askOf('goes', studio.own.landed),
    ...[sight, check].map((one) => askOf('goes', one?.ask)),
    askOf(rowKindOf(rowClose), rowClose?.ask),
    ...[side, thing, wayUp, steelPart, wiringThing].map((one) => askOf('room', one?.on)),
    ...steelFrames.goes.map((one) => askOf('goes', one?.ask)),
    ...steelFrames.rooms.map((one) => askOf('room', one?.ask)),
    askOf('room', cardBack),
    askOf('goes', wiring.goes?.ask),
    askOf('room', wiring.room?.ask),
    askOf('goes', approval?.ask),
    askOf('room', approvalRoom),
  ];
  const frameOn = useNewestFrame(asks.map((ask) => ask?.on ?? null));
  // A later frame ends the landing, so the camera never flies back to it when that frame clears.
  const { landed } = studio.own;
  const { landingDone } = studio.ownMoves;
  useEffect(() => {
    if (landed !== null && frameOn !== landed) landingDone();
  }, [frameOn, landed, landingDone]);
  const [fit, roofReveal] = useFrameFit(studio, frameOn, [closed, sheetFraming]);
  const reveal =
    [side, thing, rowClose?.reveal, wayUp, steelPart, wiringThing, ...steelFrames.reveals].find(
      (each) => each?.on === frameOn,
    ) ?? roofReveal;
  // Its own box: the road view's house, a thing checked one by one, the row whose panels are changed,
  // what is in hand on the steel while it is held — one too big for the room at this zoom is
  // framed itself, never the whole house — and the Structure step's own frames (`useSteelFrames`).
  const sightBox = sight == null ? null : { ask: sight.ask, box: sight.box, upM: null };
  const steelBox =
    steelPart === null || !steelInHand(studio)
      ? null
      : { ask: steelPart.on, box: steelPart.box, upM: null };
  const steelBoxes = [...steelFrames.goes, ...steelFrames.rooms];
  const own = [sightBox, check, rowClose, steelBox, ...steelBoxes].find(
    (each) => each !== null && frameOn === each.ask,
  );
  const wired = wiredFrameOf(wiring, approval, frameOn);
  const box = own?.box ?? wired.box;
  // A thing checked is looked at its middle height; every other frame at the roofs' top.
  const upM = own?.upM ?? wired.upM ?? aimM;
  const dropM = dropOf(studio);
  const tops = useRoofTops(studio, inRows);
  const how = useMemo(
    () => ({ dropM, tops, near: later, close: inRows, steel: whole }),
    [dropM, tops, later, inRows, whole],
  );
  const rigFit = useMemo(
    () => wiredFitOf(rigFitOf(box, fit, { upM, ...how }), wired),
    [box, fit, upM, how, wired],
  );
  const house = useMemo(() => rigFitOf(null, fit, { upM: aimM, ...how }), [fit, aimM, how]);
  const heldView = heldViewOf(studio, inPanels && onOne, steelFrames.tap);
  const kept = keptIn(studio.step, {
    ...{ steel: steelKept, wiring: wiringKept, row: rowKept, size: sizeKept },
  });
  const kind = kindOfAsk(asks, frameOn);
  const sheet = studio.roofSheet?.roof ?? null;
  const asked = useMemo(
    (): CameraFrame => ({
      ...{ on: frameOn, kind, reveal, kept, house, sheet },
      // A thing with a box of its own slides into the room by it, where it has no slide of its own.
      slide: reveal ?? (box === null || frameOn === null ? null : { on: frameOn, box, upM }),
    }),
    [frameOn, kind, reveal, box, upM, kept, house, sheet],
  );
  return { fit, rigFit, asked, free, heldView };
}

/** An ask of a kind, where it stands. */
const askOf = (kind: CameraAsk, on: object | null | undefined): CameraAsked | null =>
  on == null ? null : { on, kind };

/** What the newest ask is. */
const kindOfAsk = (asks: readonly (CameraAsked | null)[], on: object | null): CameraAsk =>
  asks.find((ask) => ask !== null && ask.on === on)?.kind ?? 'room';

/** The part that gives the view back in this step: the steel's card, a row come close to, the size card. */
const keptIn = (
  step: StudioScreen['step'],
  { steel, wiring, row, size }: Readonly<Record<'steel' | 'wiring' | 'row' | 'size', FrameKept>>,
): FrameKept => {
  if (step === 'structure') return steel;
  if (step === 'wiring') return wiring;
  return step === 'panels' ? row : size;
};

/** A row too thin for a finger, or one whose panels are changed, is gone to; any other only comes into the room. */
const rowKindOf = (row: RowFrame | null): CameraAsk =>
  row !== null && row.reveal === null ? 'goes' : 'room';

/**
 * The steps that frame the panels: the Panels step, and each step that lives in 3D, which frames the whole
 * building down to its foot, for its steel and what stands on its walls.
 */
function rowsStepOf(step: StudioScreen['step']) {
  const inPanels = step === 'panels';
  const whole = livesIn3d(step);
  return { inPanels, whole, inRows: inPanels || whole };
}

/** One row is in hand; several are picked on the whole roofs. */
const rowInHand = ({ panels: { row, picking } }: StudioScreen): boolean => row !== null && !picking;

/** Something is in hand on the steel: a picked part, or the part or row a sheet changes. */
const steelInHand = ({ step, steel }: StudioScreen): boolean =>
  step === 'structure' && steel.hand.inHand.near !== null;

/**
 * The camera keeps one thing in view itself — the row in hand, the place where people come up, what is
 * in hand on the steel, or what the Structure step frames itself (`steelKeepsOne`). The roofs are not
 * framed for the part at the foot then, nor framed back as it closes, so the person's zoom stays.
 */
const keepsOne = (studio: StudioScreen): boolean =>
  rowInHand(studio) ||
  (studio.panels.wayUp?.places.length ?? 0) > 0 ||
  steelInHand(studio) ||
  steelKeepsOne(studio) ||
  wiringKeepsOne(studio);

const FIRM: NonNullable<StudioScreen['heldView']> = { clear: null };

/**
 * A row in hand, or a place just shown, stays under the finger as the foot under it changes: only its
 * own frame moves it. So does a roof once a tap is given on it. Else the studio's own hold.
 */
const heldViewOf = (
  studio: StudioScreen,
  rowHeld: boolean,
  tapFrame: SteelTapFrame | null,
): StudioScreen['heldView'] => (rowHeld || tapFrame?.firm === true ? FIRM : studio.heldView);

/**
 * What stands at the Panels step's foot, as the camera counts its room (`useCardRoom`): a card with pages of
 * its own; or the foot at rest, its pill, a row's bar or one line about the roof. A phone's street photo
 * stands in the bar's place and is neither.
 */
function cardAt(
  { step, panels, steel, wiring, result, road }: StudioScreen,
  holder: FootHolder,
): string | null {
  const { stands } = result.customer;
  if (stands !== null) return holder === 'panels' ? `customer:${stands}` : REST;
  if (step === 'result') return resultCardAt(result);
  if (step === 'structure') return steelCardAt(steel, holder);
  if (step === 'wiring') return holder === 'panels' ? wiringCardAt(wiring.foot) : REST;
  if (step !== 'panels') return null;
  if (holder === 'bar') return road.view.open === 'closed' ? REST : null;
  return holder === 'panels' ? panelsCardAt(panels) : null;
}

/**
 * A phone's window of the signs steps back for a line's place, and the one of the drawings grows as they come: the
 * room of either is the one it takes now.
 */
const resultCardAt = ({ approval, drawings }: StudioScreen['result']): string | null =>
  approval.shown === null && drawings.shown === null ? REST : null;

/** The card of the Panels step, one with pages of its own, or one line about the roof. */
function panelsCardAt(panels: StudioScreen['panels']): string | null {
  if (panels.card !== null) return 'card';
  if (panels.sun !== null) return 'sun';
  const { picker, cut, safety, list, add, row } = panels;
  const tall = [picker, cut, safety, list, add, row?.numbers ?? null];
  // One line about the roof; also while its words are still read.
  return tall.some((part) => part !== null) ? null : REST;
}

/** The card of the Wiring step; the inverters as a list are taller than as pictures, and count as another. */
function wiringCardAt(foot: StudioScreen['wiring']['foot']): string {
  if (foot?.kind === 'boxes' && foot.boxes.slider !== null) return 'boxes-list';
  return foot?.kind ?? REST;
}

/** What stands at the Structure step's foot, as the camera counts its room: the card, its bar or a line. */
function steelCardAt(steel: StudioScreen['steel'], holder: FootHolder): string | null {
  if (holder === 'bar') return REST;
  if (holder !== 'panels') return null;
  // The weather's caption and chips, or its list: the roof keeps the room over them, the tallest one
  // seen, so a chip's longer line never moves the view.
  if (steel.weather !== null) return steel.weather.on === 'all' ? 'weather-facts' : 'weather';
  return steel.card !== null ? 'steel' : steel.said?.kind === 'failed' ? REST : null;
}

/**
 * How high the camera aims. Past the Roof step it rises to the tallest roof's top, where the things
 * and the panels stand; but for the close top view, where the roofs lie flat on the map and fill the
 * room over the card.
 */
function aimHeightOf(studio: StudioScreen, later: boolean, close: boolean): number {
  if (!later) return studio.fitUpM;
  if (close && studio.view === 'top') return 0;
  return roofsTopM(studio.scene);
}

/**
 * How far the lowest roof's top lies under the tallest one's; from straight above nothing shows of it.
 * A step that lives in 3D frames the whole building, down to its foot: the camera looks half way up it.
 */
function dropOf({ view, scene, step }: StudioScreen): number {
  const tops = scene.levels.map((level) => level.topM);
  if (view === 'top' || tops.length === 0) return 0;
  const lows = livesIn3d(step) ? scene.levels.map((level) => level.footM) : tops;
  return Math.max(...tops) - Math.min(...lows);
}

/** What the camera frames: one thing's own box, or the roofs. */
function rigFitOf(
  own: GroundBox | null,
  roofs: SceneFit | null,
  {
    upM,
    dropM,
    tops,
    near,
    close,
    steel,
  }: Required<Pick<SceneFit, 'upM' | 'dropM' | 'near' | 'close' | 'steel'>> &
    Pick<SceneFit, 'tops'>,
): SceneFit | null {
  if (own !== null) return near ? { ...own, upM, near, close, steel } : { ...own, upM };
  if (roofs === null || !near) return roofs;
  return { ...roofs, upM, near, close, steel, dropM: close ? dropM : 0, ...(tops && { tops }) };
}

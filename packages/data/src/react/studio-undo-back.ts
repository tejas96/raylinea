import {
  changeStepOf,
  type History,
  handFacesDrawn,
  historyRedone,
  historySeenAfter,
  historyUndone,
  type LidarEvent,
  linesRedo,
  linesWalk,
  NOTHING_SEEN,
  ROOF_STEP_START,
  type RoofStepEvent,
  type RoofStepState,
  type StepInHand,
  type StepWalks,
  type StudioChange,
  type StudioDocument,
  type StudioStep,
  studioChangeOf,
  type UndoSlots,
  undoRedoIn,
  undoSlotsOf,
} from '@raylinea/domain';
import { useMemo, useState } from 'react';
import type { PanelsScreen } from './panels-screen-view';
import { type StudioOnTop, type StudioOpenFacts, studioOnTop } from './studio-on-top';
import { allClosed } from './studio-views';

/** What stepping back does in the studio: Undo and Redo, and the phone's system back. */

/** What is open over the studio (`StudioOpenFacts`), and the acts that close each. */
export interface StudioBackFacts extends StudioOpenFacts {
  /** Match a corner, then the line-up sheet. */
  closeLineUp(): void;
  /** LiDAR's rows at a phone's foot, then LiDAR. */
  closeLidar(): void;
  closePanel(): void;
  closePictures(): void;
  closeSunCalendar(): void;
  closeSunChart(): void;
  closeSun(): void;
  closeSheet(): void;
  stopStairs(): void;
  /** A Your picture card closes, or a file read stops. */
  closeOwnPicture(): void;
  /** The road view's own way back: its sheet, the big view, then the road view. */
  roadBack(): void;
  /** Measure stops: its points go, nothing of the design changes. */
  stopMeasure(): void;
  /** The Panels step's part at the foot goes one step back, or closes. */
  panelsBack(): void;
  act(event: RoofStepEvent): void;
}

/**
 * The time strip's calendar and chart, and a strip the person opened (not one LiDAR holds), stand
 * over the Objects step's panel, job and pick: the way back closes them first.
 */
export function stripOnTop(facts: StudioOpenFacts): boolean {
  const top = studioOnTop(facts)[0];
  return top === 'calendar' || top === 'chart' || (top === 'sun' && !facts.sunHeld);
}

/**
 * The phone's system back, as Esc is the desktop's: the top thing open closes, in the one order
 * the foot is held in (`studioOnTop`), down to the job in hand, a picked corner and a picked roof.
 * `false` with nothing open: the way back leaves the studio.
 */
export function studioBack(facts: StudioBackFacts): boolean {
  const top = studioOnTop(facts)[0];
  if (top === undefined) return false;
  const close: Readonly<Record<StudioOnTop, () => void>> = {
    roadlineup: facts.roadBack,
    roadbig: facts.roadBack,
    match: facts.closeLineUp,
    lineup: facts.closeLineUp,
    // The picker goes back to Roofs, Roofs closes.
    picker: facts.closePanel,
    roofs: facts.closePanel,
    pictures: facts.closePictures,
    own: facts.closeOwnPicture,
    measure: facts.stopMeasure,
    panels: facts.panelsBack,
    // A height the sheet refuses keeps it open, as Done does.
    sheet: facts.closeSheet,
    // A phone's rows close first, then LiDAR goes off: LiDAR's own back.
    rows: facts.closeLidar,
    // The calendar stands over the strip and the chart: it closes first.
    calendar: facts.closeSunCalendar,
    // The chart stands above the bar: it closes, and the bar next.
    chart: facts.closeSunChart,
    // A strip LiDAR holds open is LiDAR's own: back turns LiDAR off. One the person opened closes.
    sun: facts.sunHeld ? facts.closeLidar : facts.closeSun,
    lidar: facts.closeLidar,
    road: facts.roadBack,
    stairs: facts.stopStairs,
    job: () => facts.act({ kind: 'cancel' }),
    corner: () => facts.act({ kind: 'pick_corner', corner: null }),
    roof: () => facts.act({ kind: 'let_go' }),
  };
  close[top]();
  return true;
}

/** An area drawn for more panels, that waits for its yes: Undo takes it off the roof before any change. */
export const areaInHand = ({
  here,
  add,
  addMoves,
}: Pick<PanelsScreen, 'here' | 'add' | 'addMoves'>) => ({
  waits: here && add?.areaWaits === true,
  dropInHand: () => here && addMoves.dropArea(),
});

/**
 * What Undo and Redo can do now in the step in hand: a walk through the history stops at a change
 * a later step made, which the step does not show (`undoRedoIn`).
 */
export function useUndoRedo(
  editable: boolean,
  roofStep: RoofStepState,
  history: History<StudioDocument> | null,
  here: StepInHand,
  /** Something of the step waits that Undo takes away first, with or without a past. */
  waits: boolean,
): { canUndo: boolean; canRedo: boolean } {
  const walks = useMemo(
    () => (history === null ? NO_WALKS : undoRedoIn(here, history)),
    [history, here],
  );
  const { canUndo, canRedo } = undoRedoOf(editable, jobIn(here, roofStep), walks);
  return { canUndo: canUndo || (editable && waits), canRedo };
}

/**
 * The Roof step's job as the step in hand has it: in another step a drawing or a size left in hand waits
 * for the Roof step, so nothing there walks it, closes it or stops it.
 */
export const jobIn = (here: StepInHand, roofStep: RoofStepState): RoofStepState =>
  here === 'roof' ? roofStep : ROOF_STEP_START;

/**
 * Whether Undo and Redo may press through the history: with nothing in hand, a change a later step
 * made keeps them pressable, and a press says where it waits; a drawing in hand (faces, lines) has
 * its own Undo, and waits for none.
 */
function historyWalks(roofStep: RoofStepState, walks: StepWalks) {
  const says = roofStep.kind === 'idle';
  return {
    undoes: walks.undo || (says && walks.undoWaitsIn !== null),
    redoesAt: walks.redo || (says && walks.redoWaitsIn !== null),
  };
}

const NO_WALKS: StepWalks = { undo: false, redo: false, undoWaitsIn: null, redoWaitsIn: null };

/**
 * What Undo and Redo can do now: while drawing, Undo takes the last corner off; with nothing in
 * hand, they walk the design's history as far as the step in hand may (`walks`); Redo waits while
 * a roof is drawn, sized or dragged.
 */
export function undoRedoOf(
  editable: boolean,
  roofStep: RoofStepState,
  walks: StepWalks,
): { canUndo: boolean; canRedo: boolean } {
  const { undoes, redoesAt } = historyWalks(roofStep, walks);
  // The size card's rectangle is not in the history: Undo has nothing to take while it is open.
  if (!editable || roofStep.kind === 'typing') return { canUndo: false, canRedo: false };
  // While drawing, Undo takes a corner off or brings wiped ones back; just after a stop, it takes
  // the stopped drawing up again.
  // Between the faces drawn by hand, with no corner in hand, they walk the history: Undo takes the
  // last face back, and drawing goes on.
  // So do they between lines traced on a roof: Undo takes the last cut back.
  const walking = roofStep.kind === 'idle' || facesBetween(roofStep) || linesBetween(roofStep);
  // A length in the box or a drag in hand: Undo puts it back, with or without a past.
  const inHand = roofStep.kind === 'sizing' || roofStep.kind === 'dragging';
  const back =
    inHand ||
    (roofStep.kind === 'drawing' && !walking
      ? roofStep.corners.length > 0 ||
        roofStep.wiped !== null ||
        (roofStep.lines !== undefined && !linesWalk(roofStep.lines))
      : (roofStep.kind === 'idle' && Boolean(roofStep.left)) || undoes);
  // While lines are traced, Redo waits for a cut Undo took back: a loose line since drops it.
  const redoes =
    roofStep.kind !== 'drawing' || roofStep.lines === undefined || linesRedo(roofStep.lines);
  return { canUndo: back, canRedo: walking && redoes && redoesAt };
}

/**
 * Which of Undo and Redo have come (`undoSlotsOf`), from what the history has held this session:
 * kept when "Open theirs" starts the history again, so they keep their places in the tools. In the Panels
 * step, where every act is one Undo, both stand from the start (`stand`), as its pictures draw them: the
 * first change there moves no tool.
 */
export function useUndoSlots(
  editable: boolean,
  stand: boolean,
  roofStep: RoofStepState,
  history: History<StudioDocument> | null,
): UndoSlots {
  // What the history has held, carried from render to render as state, never a ref written
  // while rendering: a render thrown away forgets nothing that was shown.
  const [seen, setSeen] = useState(() => historySeenAfter(NOTHING_SEEN, history));
  const now = historySeenAfter(seen, history);
  if (now !== seen) setSeen(now);
  const shown = editable ? now : NOTHING_SEEN;
  return useMemo(
    () => (editable && stand ? BOTH_COME : undoSlotsOf(roofStep, shown)),
    [editable, stand, roofStep, shown],
  );
}

const BOTH_COME: UndoSlots = { undo: true, redo: true };

/** Drawing faces by hand, between two faces: no corner placed and none wiped to bring back. */
export function facesBetween(step: RoofStepState): boolean {
  return (
    step.kind === 'drawing' &&
    step.faces !== undefined &&
    step.corners.length === 0 &&
    step.wiped === null
  );
}

/**
 * Tracing lines on a roof, between two lines: nothing drawn, none wiped, and the last line not one
 * that waits loose; Undo and Redo walk the design, and a line that cut the roof goes back.
 */
export function linesBetween(step: RoofStepState): boolean {
  return (
    step.kind === 'drawing' &&
    linesWalk(step.lines) &&
    step.corners.length === 0 &&
    step.wiped === null
  );
}

/**
 * Faces are drawn on a roof only while it is of any shape with ground left to cover: a step
 * through the history that leaves it otherwise ends the drawing.
 */
export function facesStillDrawn(document: StudioDocument, roof: number): boolean {
  const held = document.roofs[roof];
  return held?.shape?.is === 'any' && handFacesDrawn(held) !== 'whole';
}

/** One step back or on through the design's history, and what that step changes, for the bar. */
export function historyStep(
  history: History<StudioDocument>,
  undone: boolean,
  here: StepInHand,
): {
  readonly next: History<StudioDocument>;
  readonly change: StudioChange;
  readonly step: StudioStep | null;
} {
  const next = undone ? historyUndone(history) : historyRedone(history);
  // The change named is the one as it was made: Undo takes back the step into the present.
  const [before, after] = undone
    ? [next.present, history.present]
    : [history.present, next.present];
  const step = changeStepOf(before, after);
  // What a person changed in Result is in a list that may be closed: it is named there too.
  const seen = step === here && here !== 'result';
  return { next, change: studioChangeOf(before, after), step: seen ? null : step };
}

/**
 * Undo and Redo. A height, a number, a length or a drag in hand is put back first; while drawing,
 * Undo takes the last corner off; between faces drawn by hand, and with nothing in hand, they walk
 * the design's history (`walk`).
 */
export function undoRedoMoves(args: {
  /** The parts that may hold something not kept yet: the first that lets go takes the Undo. */
  inHand: readonly { dropInHand(): boolean }[];
  step: { readonly current: RoofStepState };
  act: (event: RoofStepEvent) => void;
  walk: (undone: boolean) => void;
  latest: { readonly current: History<StudioDocument> | null };
  /** The step in hand: a walk never changes what it does not show (`undoRedoIn`). */
  steps: { readonly step: StepInHand };
}) {
  const { step, act } = args;
  // A change a later step made is never walked from here: the bar says which step holds it.
  const walk = (undone: boolean) => {
    const at = args.latest.current;
    if (at === null) return;
    const may = undoRedoIn(args.steps.step, at);
    if (undone ? may.undo : may.redo) {
      args.walk(undone);
      return;
    }
    const step = undone ? may.undoWaitsIn : may.redoWaitsIn;
    if (step !== null) act({ kind: 'walk_waits', undone, step });
  };
  return {
    undo: () => {
      if (args.inHand.some((part) => part.dropInHand())) return;
      const now = jobIn(args.steps.step, step.current);
      const left = now.kind === 'idle' && Boolean(now.left);
      if (facesBetween(now) || linesBetween(now)) walk(true);
      else if (now.kind === 'drawing' || left) act({ kind: 'undo_corner' });
      else if (now.kind === 'sizing' || now.kind === 'dragging' || now.kind === 'typing')
        act({ kind: 'cancel' });
      else walk(true);
    },
    redo: () => {
      const now = jobIn(args.steps.step, step.current);
      const lines = now.kind === 'drawing' && now.lines !== undefined;
      if (now.kind === 'idle' || facesBetween(now) || (lines && linesRedo(now.lines))) walk(false);
    },
  };
}

/**
 * Into another step: the Roof step's parts close and its job ends, so Undo there never takes the
 * Roof step's stopped drawing up again. `false` while a length or a height in hand keeps it.
 */
export function roofStepLeft(input: {
  readonly keepLength: () => boolean;
  readonly act: (event: RoofStepEvent) => void;
  readonly panel: Parameters<typeof allClosed>[0];
  readonly sheet: Parameters<typeof allClosed>[1];
  readonly lidarAct: (event: LidarEvent) => void;
}): boolean {
  if (!input.keepLength() || !allClosed(input.panel, input.sheet)) return false;
  input.act({ kind: 'step_left' });
  input.lidarAct({ kind: 'off' });
  return true;
}

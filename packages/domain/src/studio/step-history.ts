import type { StudioDocument } from './document';
import type { History } from './history';
import { STUDIO_STEPS, type StudioStep, stepShows } from './steps';

/**
 * The step that owns each part of the design. Every part names one, so a part a later step adds
 * does not build until it says whose it is; that step's Undo is then kept from the steps before it.
 */
const PART_STEP: Readonly<Record<keyof StudioDocument, StudioStep>> = {
  schemaVersion: 'roof',
  picture: 'roof',
  drawnOn: 'roof',
  roofs: 'roof',
  pictureScale: 'roof',
  ownPicture: 'roof',
  plan: 'roof',
  stairsSkipped: 'roof',
  flatRoofs: 'roof',
  site: 'roof',
  linesOf: 'roof',
  shiftBy: 'roof',
  truePlaceBy: 'roof',
  objects: 'objects',
  objectsSettled: 'objects',
  objectShiftBy: 'objects',
  panels: 'panels',
  steel: 'structure',
  wiring: 'wiring',
  bom: 'result',
  energy: 'result',
};

/** The parts in the steps' order: the earliest step's first. */
const PARTS = (Object.keys(PART_STEP) as (keyof StudioDocument)[]).sort(
  (a, b) => STUDIO_STEPS.indexOf(PART_STEP[a]) - STUDIO_STEPS.indexOf(PART_STEP[b]),
);

/** Two values hold the same content. */
const same = (a: unknown, b: unknown): boolean =>
  a === b || JSON.stringify(a) === JSON.stringify(b);

/**
 * A part changed: a new value, unless it was only rebuilt with the same content. A list is read
 * item by item, and only an item that is not the very same is written out, so a change to one roof
 * of a large design costs that roof alone.
 */
function partChanged(before: unknown, after: unknown): boolean {
  if (before === after) return false;
  if (!Array.isArray(before) || !Array.isArray(after)) return !same(before, after);
  return before.length !== after.length || before.some((item, i) => !same(item, after[i]));
}

/**
 * The step a change of the design belongs to: the earliest step whose part it changed — a roof
 * moved with its things on it is the Roof step's change; `null` when nothing changed.
 */
export function changeStepOf(before: StudioDocument, after: StudioDocument): StudioStep | null {
  const part = PARTS.find((key) => partChanged(before[key], after[key]));
  return part === undefined ? null : PART_STEP[part];
}

/**
 * The step that made the change next to Undo (`undone`) or to Redo, as it was written down when it was made: a
 * row's height set in the Structure step is that step's change, though it is kept on the panels. A change with
 * no step written is named by the part it changed. `null` with no such change.
 */
export function walkStepOf(history: History<StudioDocument>, undone: boolean): StudioStep | null {
  const { past, present, future, made } = history;
  const [from, to] = undone ? [past.at(-1), present] : [present, future[0]];
  if (from === undefined || to === undefined) return null;
  return made[undone ? past.length - 1 : past.length] ?? changeStepOf(from, to);
}

/** What Undo and Redo may walk in a step, and the later step that holds a change it may not. */
export interface StepWalks {
  readonly undo: boolean;
  readonly redo: boolean;
  /** The step that made the change Undo would take back, where this step may not; else `null`. */
  readonly undoWaitsIn: StudioStep | null;
  /** The step that made the change Redo would bring again, where this step may not; else `null`. */
  readonly redoWaitsIn: StudioStep | null;
}

/**
 * What Undo and Redo may walk in the step in hand: the change next to each only when the step shows
 * that change's step (`stepShows`), so a step never changes what it does not show — the Roof step
 * stops at a change the Objects step made, says where it waits, and Undo walks it from there. Whether it may
 * is read from the parts the change touched; the step it waits in is the one that made it, where that one
 * shows them.
 */
export function undoRedoIn(here: StudioStep, history: History<StudioDocument>): StepWalks {
  const stepOf = (from: StudioDocument | undefined, to: StudioDocument | undefined) =>
    from === undefined || to === undefined ? null : (changeStepOf(from, to) ?? here);
  const undoStep = stepOf(history.past.at(-1), history.present);
  const redoStep = stepOf(history.present, history.future[0]);
  const may = (step: StudioStep | null) => step !== null && stepShows(here, step);
  const waitsIn = (step: StudioStep | null, undone: boolean) => {
    if (step === null || may(step)) return null;
    const made = walkStepOf(history, undone);
    return made !== null && stepShows(made, step) ? made : step;
  };
  return {
    undo: may(undoStep),
    redo: may(redoStep),
    undoWaitsIn: waitsIn(undoStep, true),
    redoWaitsIn: waitsIn(redoStep, false),
  };
}

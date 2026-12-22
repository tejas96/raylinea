import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { History } from './history';
import {
  NO_SHIFT,
  placesKept,
  placesShownOf,
  roofOn,
  roofShiftOn,
  shifted,
  shiftsStepped,
  stepOf,
  stepsBy,
} from './picture-places';
import type { PicturePlace } from './pictures';
import type { ValueSetter } from './roof-parts';
import { withRiders } from './roof-riders';
import { sameCorners } from './roof-scene-motion';

/**
 * Whose a roof's straight-down place is, and the system's place on the scan (`T-M05-002`, M2, R1,
 * B2): on a sure fit the system sets the straight-down place as a system value, never a person's;
 * a person's whole move of it makes it theirs. Every person's change keeps each roof's place on the
 * other pictures (`historyWithPlacesKept`).
 */

/**
 * The record with `ids` set to `by`, and only roofs that stand kept: a deleted roof's entry goes,
 * so the record never outgrows the design (the contract caps it at the roofs a design may hold).
 */
function recordWith(
  document: StudioDocument,
  ids: Iterable<string>,
  by: ValueSetter,
): Record<string, ValueSetter> {
  const standing = new Set(document.roofs.map((roof) => roof.id));
  const record: Record<string, ValueSetter> = {};
  for (const [id, setter] of Object.entries(document.truePlaceBy ?? {})) {
    if (standing.has(id)) record[id] = setter;
  }
  for (const id of ids) if (standing.has(id)) record[id] = by;
  return record;
}
const CM = 100;
const toCm = (metres: number) => Math.round(metres * CM) / CM;

/**
 * A new step of the history with each roof moved whole kept on the other pictures, counted from
 * the state the change was made on: the one shown (arrow keys joined into one step build on it),
 * else the one before the step (a drag laid on where it began). An Undo or a Redo hands back a
 * state as it was saved, and is left as it is.
 */
export function historyWithPlacesKept(
  before: History<StudioDocument> | null,
  next: History<StudioDocument>,
): History<StudioDocument> {
  if (before !== null) {
    if (next.present === before.past.at(-1) || next.present === before.future[0]) return next;
  }
  const made = next.present;
  const from = [before?.present, next.past.at(-1)].find(
    (state) =>
      state !== undefined &&
      state.shiftBy === made.shiftBy &&
      placesShownOf(state) === placesShownOf(made),
  );
  if (from === undefined) return next;
  const present = truePlacesTaken(from, placesKept(from, made));
  return present === made ? next : { ...next, present };
}

/**
 * A person's edit that moved a roof's straight-down place whole makes that place the person's
 * (`T-M05-002`, R1): the system never moves it again. A reshape, or a move on another picture that
 * leaves the straight-down place, changes nothing of whose it is.
 */
function truePlacesTaken(before: StudioDocument, after: StudioDocument): StudioDocument {
  const was = new Map(before.roofs.map((roof) => [roof.id, roof]));
  const taken = after.roofs.flatMap((roof) => {
    const old = was.get(roof.id);
    if (old === undefined || truePlaceByOf(after, roof.id) === 'person') return [];
    const step = stepOf(roofOn(before, old, 'straight_down'), roofOn(after, roof, 'straight_down'));
    return step === null ? [] : [roof.id];
  });
  if (taken.length === 0) return after;
  return { ...after, truePlaceBy: recordWith(after, taken, 'person') };
}

/** A building the system moves onto the scan: its roofs, by id, and how far. */
export interface TruePlaceMove {
  readonly roofs: readonly string[];
  readonly by: GroundPoint;
}

/** The roofs the system moves, by id, and how far: those whose straight-down place is its own. */
export function truePlaceStepsOf(
  document: StudioDocument,
  moves: readonly TruePlaceMove[],
): ReadonlyMap<string, GroundPoint> {
  const steps = new Map<string, GroundPoint>();
  for (const move of moves) {
    if (move.by.east === 0 && move.by.north === 0) continue;
    for (const id of move.roofs) {
      const known = document.roofs.some((roof) => roof.id === id);
      if (known && truePlaceByOf(document, id) === 'system') steps.set(id, move.by);
    }
  }
  return steps;
}

/**
 * The design with each sure fit's roofs moved to their place on the scan, on the straight-down
 * picture alone (`T-M05-002`, M2): a roof whose straight-down place is a person's is left, the
 * picture shown stays, and the place on every other picture is kept. Each roof moved is recorded as
 * the system's.
 */
function withTruePlaces(document: StudioDocument, moves: readonly TruePlaceMove[]): StudioDocument {
  const steps = truePlaceStepsOf(document, moves);
  if (steps.size === 0) return document;
  const record = recordWith(document, steps.keys(), 'system');
  return { ...movedOn(document, steps, 'straight_down'), truePlaceBy: record };
}

/**
 * The system's places through the history (`T-M05-002`, B2): set as the system sets heights
 * (`historyWithSiteHeights`) — not a person's edit, not an Undo step. Each state whose roof stands
 * at the straight-down place the fits were worked at takes the move, so Undo never takes it back;
 * a state with the roof elsewhere keeps its own. The history comes back as it was when nothing
 * moves, so nothing is saved for a fit alone.
 */
export function historyWithTruePlaces(
  history: History<StudioDocument>,
  moves: readonly TruePlaceMove[],
): History<StudioDocument> {
  if (moves.length === 0) return history;
  const now = history.present;
  const atFit = (state: StudioDocument) =>
    moves.filter((move) =>
      move.roofs.every((id) => {
        const there = now.roofs.find((roof) => roof.id === id);
        const here = state.roofs.find((roof) => roof.id === id);
        if (there === undefined || here === undefined) return false;
        return sameCorners(
          roofOn(now, there, 'straight_down'),
          roofOn(state, here, 'straight_down'),
        );
      }),
    );
  // What stands on a roof goes with it, in every state the roof moves in, so an Undo or a Redo
  // never finds a thing off its roof.
  const placed = (state: StudioDocument) => withRiders(state, withTruePlaces(state, atFit(state)));
  const present = withRiders(now, withTruePlaces(now, moves));
  if (present === now) return history;
  return {
    ...history,
    past: history.past.map(placed),
    present,
    future: history.future.map(placed),
  };
}

/**
 * Whose a roof's straight-down place is (`T-M05-002`, M2): as the design records it; on a design
 * from before the record, a roof with no shift of its own on any picture is the system's, and one
 * a person moved on a picture is the person's.
 */
export function truePlaceByOf(document: StudioDocument, roofId: string): ValueSetter {
  const recorded = document.truePlaceBy?.[roofId];
  if (recorded !== undefined) return recorded;
  const shifts = Object.values(document.shiftBy ?? {});
  const own = shifts.some((each) => {
    const shift = each?.[roofId];
    return shift !== undefined && (shift.east !== 0 || shift.north !== 0);
  });
  return own ? 'person' : 'system';
}

/**
 * The design with roofs moved whole at their straight-down places to where `there` holds them, by
 * id, every other picture's place kept (`T-M05-002`, M3): LiDAR moves the straight-down place alone,
 * whichever picture shows, and a place a person moves is theirs.
 */
export function truePlacesMoved(document: StudioDocument, there: readonly Roof[]): StudioDocument {
  const steps = new Map<string, GroundPoint>();
  for (const roof of there) {
    const now = document.roofs.find((one) => one.id === roof.id);
    const step = now === undefined ? null : stepOf(roofOn(document, now, 'straight_down'), roof);
    if (step !== null) steps.set(roof.id, step);
  }
  if (steps.size === 0) return document;
  const record = recordWith(document, steps.keys(), 'person');
  return { ...movedOn(document, steps, 'straight_down'), truePlaceBy: record };
}

/** Each roof stepped on `place` alone: on screen with the others kept, or by its shift there. */
function movedOn(
  document: StudioDocument,
  steps: ReadonlyMap<string, GroundPoint>,
  place: PicturePlace,
): StudioDocument {
  if (placesShownOf(document) === place) {
    const opened = (other: PicturePlace) => document.shiftBy?.[other] !== undefined;
    const shiftBy = shiftsStepped(document, place, stepsBy(steps), opened);
    const roofs = document.roofs.map((roof) => shifted(roof, steps.get(roof.id) ?? NO_SHIFT));
    return { ...document, roofs, shiftBy };
  }
  const entries = { ...document.shiftBy?.[place] };
  for (const roof of document.roofs) {
    const step = steps.get(roof.id);
    if (step === undefined) continue;
    const was = roofShiftOn(document, roof, place);
    entries[roof.id] = {
      east: toCm(was.east + step.east) + 0,
      north: toCm(was.north + step.north) + 0,
    };
  }
  return { ...document, shiftBy: { ...document.shiftBy, [place]: entries } };
}

/**
 * Back to automatic (`T-M05-002`, M9): the roofs' straight-down places are the system's again; the
 * next fits put them on the scan, as a system value.
 */
export function truePlacesGivenBack(
  document: StudioDocument,
  ids: readonly string[],
): StudioDocument {
  const mine = ids.filter((id) => truePlaceByOf(document, id) === 'person');
  if (mine.length === 0) return document;
  return { ...document, truePlaceBy: recordWith(document, mine, 'system') };
}

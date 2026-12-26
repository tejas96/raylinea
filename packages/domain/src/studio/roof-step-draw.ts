import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { type DraftTap, draftClosesAt, draftTap } from './roof-draw';
import { drawnAnew } from './roof-drawn-from';
import { cornerOffRoof, handFacesKept, handFaceTargets } from './roof-hand-faces';
import { lineAt } from './roof-lines';
import { roofPickedAt } from './roof-pick';
import {
  NO_SNAP_TARGETS,
  SNAP_M,
  type SnapOwner,
  type Snapped,
  type SnapTargets,
} from './roof-snap';
import { IN_HAND_M, inHandTargets } from './roof-snap-in-hand';
import { draftSpot } from './roof-snap-spot';
import {
  type DraftLeft,
  idle,
  picksPart,
  type RoofStepEvent,
  type RoofStepOutcome,
  type RoofStepState,
  stay,
} from './roof-step-state';

/**
 * The roof step's drawing: a corner tapped, the shape closed, a drawing
 * stopped and taken up again by Undo; a closed roof stands at once, and Undo takes it back. The reducer
 * (`roof-step.ts`) routes each event here.
 */

/** The roof a state holds, kept picked when it ends: the one dragged, sized or picked. */
export function roofHeld(state: RoofStepState): number | null {
  if (state.kind === 'dragging') return state.grip.roof;
  if (state.kind === 'sizing' || state.kind === 'idle') return state.roof;
  return null;
}

type Drawing = Extract<RoofStepState, { kind: 'drawing' }>;

/**
 * What a corner drawn now pulls to: the roofs of the house in hand — the one its corners are on,
 * or before the first the one under the pen (`pen`, the pointer by default); while a face is
 * drawn, its roof's outline and the faces drawn on it before. A roof of another building, and the
 * site's traced buildings, never pull: the map is placed on them by True position and LiDAR.
 */
export function drawTargetsOf(
  state: Drawing,
  document: StudioDocument,
  pen: GroundPoint | null = state.pointer,
): SnapTargets {
  if (state.faces === undefined) {
    // A corner the magnet held on a roof's line past its end stands up to a reach off that roof,
    // so the corners find the house within a reach too, never less than on its wall.
    const placed = state.corners.length > 0;
    const reach = state.reach ?? SNAP_M;
    const inHand = inHandTargets(document, {
      spots: placed ? state.corners : pen === null ? [] : [pen],
      within: placed ? Math.max(IN_HAND_M, reach) : reach,
    });
    return withLinesOf(document, inHand);
  }
  const roof = document.roofs[state.faces];
  return roof === undefined ? NO_SNAP_TARGETS : handFaceTargets(roof, state.faces);
}

/**
 * The targets of the roofs in hand, with the lines on them: a line traced
 * on a roof pulls to its corners, the middles of its sides and the lines already on it.
 */
function withLinesOf(document: StudioDocument, targets: SnapTargets): SnapTargets {
  const roofs = new Set(targets.edges.map((edge) => edge.owner.roof));
  const lines = [...roofs].flatMap((index) => {
    const roof = document.roofs[index];
    if (roof === undefined || handFacesKept(roof).length === 0) return [];
    const faces = handFaceTargets(roof, index);
    const ownedByFace = <T extends { owner: SnapOwner }>(each: T) => each.owner.kind === 'face';
    return [{ corners: faces.corners.filter(ownedByFace), edges: faces.edges.filter(ownedByFace) }];
  });
  if (lines.length === 0) return targets;
  return {
    corners: [...targets.corners, ...lines.flatMap((each) => each.corners)],
    edges: [...targets.edges, ...lines.flatMap((each) => each.edges)],
  };
}

/** A shape begun anew is the person's own, no longer the thing's it was drawn from. */
function withoutThingAnew(state: Drawing): Drawing {
  const { from, ...own } = state;
  if (state.corners.length > 0 || from === undefined) return state;
  const left = drawnAnew(from);
  return left === undefined ? own : { ...own, from: left };
}

/** A face's corner stays on its roof: one tapped off it is refused where it falls. */
export function keptOnFaceRoof(state: Drawing, document: StudioDocument, tap: DraftTap): DraftTap {
  if (state.faces === undefined || tap.kind !== 'added') return tap;
  const roof = document.roofs[state.faces];
  const corner = tap.corners.at(-1);
  const off = roof === undefined || corner === undefined || cornerOffRoof(roof, corner);
  return off ? { kind: 'refused', refusal: 'outside_roof' } : tap;
}

export function tapped(
  state: RoofStepState,
  at: GroundPoint,
  document: StudioDocument,
  tapReach: number = SNAP_M,
): RoofStepOutcome {
  // A tap on a line on a roof picks it, and its roof.
  const line = state.kind === 'idle' ? lineAt(document, at, tapReach) : null;
  if (line !== null) {
    const picked = { kind: 'idle', roof: line.roof, picked: null, line } as const;
    return stay({ ...picked, said: { kind: 'line_picked' } });
  }
  if (state.kind === 'idle' && picksPart(state)) {
    return stay(idle(null, state.roof));
  }
  // A tap inside a roof picks it — the top one first, then the one under it; on open ground, none.
  if (state.kind === 'idle') return stay(idle(null, roofPickedAt(document, at, state.roof)));
  if (state.kind !== 'drawing') return stay(state);
  const targets = drawTargetsOf(state, document, at);
  // On the grid the magnet's holds go first and the whole metre last: the corner is held level or
  // square, then lands on the grid; nothing snaps it again after.
  const grid = state.grid === true && state.magnet;
  const reach = state.reach ?? SNAP_M;
  const spot = grid ? onGrid(state, draftSpot(state.corners, at, targets, true, reach).point) : at;
  const tap = keptOnFaceRoof(
    state,
    document,
    draftTap(state.corners, spot, targets, state.magnet && !grid, reach),
  );
  if (tap.kind === 'same') return stay(state);
  if (tap.kind === 'refused') return stay({ ...state, refused: tap.refusal });
  // A new corner after the trash: the wiped corners are behind it, and Undo no longer brings them.
  return stay({
    ...withoutThingAnew(state),
    corners: tap.corners,
    pointer: null,
    spot: null,
    refused: null,
    wiped: null,
  });
}

/**
 * A drawing from these corners, none for a fresh one, the magnet as picked. `faces`: the roof whose next
 * face is drawn by hand; a face is never drawn on the bare grid's whole metres.
 */
export function drawing(
  magnet: boolean,
  corners: readonly GroundPoint[] = [],
  grid = false,
  faces?: number,
): Drawing {
  return {
    kind: 'drawing',
    corners,
    pointer: null,
    spot: null,
    refused: null,
    magnet,
    wiped: null,
    ...(faces === undefined ? { grid } : { grid: false, faces }),
  };
}

/** The bare grid's step: a corner drawn there lands on a whole metre. */
export const GRID_STEP_M = 1;

/**
 * A side within this many degrees of a grid line follows the line: on the bare grid most roofs do,
 * and a tap a little off would tilt the side a whole metre.
 */
export const GRID_LINE_DEGREES = 10;

/**
 * Where a tap or the pointer counts on the bare grid, while the magnet is on: a side nearly along
 * a grid line follows it, then the corner lands on the nearest whole metre. Alt (the magnet off)
 * draws free, as it does on a picture.
 */
export function onGrid(
  state: Extract<RoofStepState, { kind: 'drawing' }>,
  at: GroundPoint,
): GroundPoint {
  if (!state.grid || !state.magnet) return at;
  // `+ 0` turns -0 into 0: a corner on the line reads 0, never -0.
  const step = (v: number) => Math.round(v / GRID_STEP_M) * GRID_STEP_M + 0;
  const last = state.corners.at(-1);
  if (last === undefined) return { east: step(at.east), north: step(at.north) };
  const east = at.east - last.east;
  const north = at.north - last.north;
  const off =
    (Math.atan2(
      Math.min(Math.abs(east), Math.abs(north)),
      Math.max(Math.abs(east), Math.abs(north)),
    ) *
      180) /
    Math.PI;
  const along = off <= GRID_LINE_DEGREES;
  const level = Math.abs(east) >= Math.abs(north);
  return {
    east: along && !level ? last.east : step(at.east),
    north: along && level ? last.north : step(at.north),
  };
}

/**
 * The pencil, or a roof drawn from given corners. After a drawing stopped with corners placed, the pencil
 * starts anew with that one behind it: Undo still takes it up again, until the next corner.
 */
export function drawn(
  state: RoofStepState,
  { magnet, grid, corners, from }: Extract<RoofStepEvent, { kind: 'draw' }>,
): RoofStepOutcome {
  if (state.kind === 'drawing' && corners === undefined) return stay(state);
  const of = from === undefined ? {} : { from };
  return stay({ ...drawing(magnet, corners, grid), ...of, wiped: behindOf(state) });
}

/** The drawing Undo would take up again: the one in hand, else the one it wiped or that stopped before it. */
function behindOf(state: RoofStepState): DraftLeft | null {
  if (state.kind === 'idle') return state.left ?? null;
  if (state.kind !== 'drawing') return null;
  const loose = state.lines?.loose.length ?? 0;
  return state.corners.length === 0 && loose === 0 ? state.wiped : draftLeftOf(state);
}

/** What a drawing leaves for Undo: its corners, and the lines that wait loose with them. */
function draftLeftOf(state: Drawing): DraftLeft {
  const { corners, magnet, grid = false, faces, lines, from } = state;
  return {
    ...{ corners, magnet, grid },
    ...(faces === undefined ? {} : { faces }),
    ...(lines === undefined || lines.loose.length === 0 ? {} : { lines }),
    ...(from === undefined ? {} : { from }),
  };
}

/** The trash while drawing: every corner goes, drawing goes on, and Undo brings them back. */
export const wiped = (state: Drawing): RoofStepState =>
  state.corners.length < 2
    ? state
    : { ...state, corners: [], wiped: draftLeftOf(state), spot: null, refused: null };

/**
 * Stop drawing: the corners go, and Undo takes them up again, which the bar says; with none placed yet, the
 * drawing behind it. Lines left loose go with the drawing, and come back with it. A thing it was drawn from
 * stands as it did.
 */
export function stopped(state: RoofStepState): RoofStepOutcome {
  const left = state.kind === 'drawing' ? behindOf(state) : null;
  if (left === null) return stay(idle(null, roofHeld(state)));
  const said = { kind: 'drawing_stopped' } as const;
  return stay({ kind: 'idle', roof: null, picked: null, said, left });
}

/** Undo while drawing, or just after stopping: the last corner goes, or what was wiped or stopped comes back. */
export function cornerUndone(state: RoofStepState): RoofStepOutcome {
  if (state.kind === 'idle' && state.left) {
    return stay({ ...drawing(state.left.magnet), ...state.left });
  }
  if (state.kind !== 'drawing') return stay(state);
  if (state.corners.length === 0 && state.wiped !== null) {
    // It goes on with the magnet as it is now, and as what it was drawn of: never as what this one is of.
    const { magnet, wiped: back, from: _from, faces: _faces, ...rest } = state;
    return stay({ ...rest, ...back, magnet, wiped: null, refused: null });
  }
  return stay({ ...state, corners: state.corners.slice(0, -1), refused: null, undone: true });
}

/**
 * The roof picked while looking: the one tapped or last changed, or the only one. Its handles show,
 * and the bar's trash deletes it. A roof Undo or another's save took away is picked no more.
 */
export function pickedRoofOf(
  state: Extract<RoofStepState, { kind: 'idle' }>,
  document: StudioDocument,
): number | null {
  const picked = state.roof !== null && state.roof < document.roofs.length ? state.roof : null;
  return picked ?? (document.roofs.length === 1 ? 0 : null);
}

/**
 * The spot under the pointer while drawing. Within reach of the first corner, closing wins over
 * every snap: the spot is that corner, with no guide.
 */
export function spotAt(
  state: Extract<RoofStepState, { kind: 'drawing' }>,
  at: GroundPoint | null,
  targets: SnapTargets,
): Snapped | null {
  if (at === null) return null;
  const first = state.corners[0];
  const reach = state.reach ?? SNAP_M;
  if (first !== undefined && draftClosesAt(state.corners, at, reach)) {
    return { point: first, snap: null, guides: [] };
  }
  const spot = draftSpot(state.corners, at, targets, state.magnet, reach);
  // On the grid the held spot then lands on the whole metre, as the tap will.
  return state.grid === true && state.magnet ? { ...spot, point: onGrid(state, spot.point) } : spot;
}

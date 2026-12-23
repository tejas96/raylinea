import type { StudioDocument } from './document';
import { type GroundPoint, savedPoint } from './ground';
import { filledCells, panelCorners, panelSizeOf, rowLayOf } from './panel-rows';
import { pointInside } from './roof-shape';
import type { SteelWalk } from './steel-ground';
import type { WalkId } from './steel-ids';
import { walkChanged, walkRemoved, walkSplit } from './steel-walks-edit';
import {
  alongOf,
  lengthOf,
  minus,
  moved,
  offRing,
  rightOf,
  samplesOf,
  unit,
  type Way,
} from './steel-walks-site';

/**
 * A panel laid over a walkway: the change that does it is held in the
 * step where it was made for one question — *Move the walkway* off the new glass, or *Keep the panel*
 * and take out the walkway's stretch under it. Nothing is saved before the answer. An inspection
 * walkway hangs under the frame on purpose, so it never asks; a walkway the glass stood over already
 * before the change asks nothing again.
 */

/** A walkway the change put glass over: whether a free place stands near enough to move it to. */
export interface WalkCoveredOne {
  readonly id: WalkId;
  readonly moves: boolean;
}

export interface WalksCovered {
  readonly walks: readonly WalkCoveredOne[];
}

/** Points along a walkway this far apart are read against the glass. */
const SAMPLE_M = 0.1;
/** A walkway moves sideways in steps of this, no farther than `MOVE_MOST_M` either way. */
const MOVE_STEP_M = 0.05;
const MOVE_MOST_M = 3;
/** A stretch shorter than this left beside the glass is no walkway: it goes with the piece. */
const PIECE_LEAST_M = 0.5;

/** Each panel's four corners seen from above, by the roof it stands on. */
function glassOf(document: StudioDocument): ReadonlyMap<string, readonly GroundPoint[][]> {
  const glass = new Map<string, GroundPoint[][]>();
  const panels = document.panels;
  for (const row of panels?.rows ?? []) {
    const kind = panels?.kinds.find((one) => one.id === row.kind);
    const size = kind === undefined ? null : panelSizeOf(kind.spec, row.way);
    if (size === null) continue;
    const lay = rowLayOf(row, size);
    const quads = filledCells(row).map((cell) => [...panelCorners(row, lay, cell)]);
    glass.set(row.on, [...(glass.get(row.on) ?? []), ...quads]);
  }
  return glass;
}

/** A point of a walkway, `half` its width, stands under one of these panels. */
const underGlass = (at: GroundPoint, half: number, quads: readonly GroundPoint[][]) =>
  quads.some((quad) => offRing(at, quad) < half);

/** A walkway's line with glass over any part of it. */
const lineCovered = (line: readonly GroundPoint[], half: number, quads: readonly GroundPoint[][]) =>
  quads.length > 0 && samplesOf(line, SAMPLE_M).some((at) => underGlass(at, half, quads));

const halfOf = (walk: SteelWalk) => walk.widthM.metres / 2;

/** The way square to a walkway's run, from its first point to its last. */
function sideOf(line: readonly GroundPoint[]): Way {
  const first = line[0];
  const last = line[line.length - 1];
  return rightOf(
    unit(
      first === undefined || last === undefined
        ? (first ?? { east: 1, north: 0 })
        : minus(last, first),
    ),
  );
}

/**
 * The shortest move sideways that takes a walkway off every panel and keeps it on its roof; `null`
 * where none stands within the reach.
 */
function moveOf(
  walk: SteelWalk,
  document: StudioDocument,
  quads: readonly GroundPoint[][],
): Way | null {
  const ring = document.roofs.find((roof) => roof.id === walk.on)?.corners ?? [];
  const side = sideOf(walk.line);
  const half = halfOf(walk);
  for (let k = 1; k * MOVE_STEP_M <= MOVE_MOST_M + 1e-9; k++) {
    for (const sign of [1, -1]) {
      const by = sign * k * MOVE_STEP_M;
      const line = walk.line.map((at) => moved(at, side, by));
      const onRoof = samplesOf(line, SAMPLE_M).every((at) => pointInside(at, ring));
      if (onRoof && !lineCovered(line, half, quads))
        return { east: side.east * by, north: side.north * by };
    }
  }
  return null;
}

/** The walkways the change from `before` to `after` laid glass over; `null` with none. */
export function steelWalksCoveredOf(
  before: StudioDocument,
  after: StudioDocument,
): WalksCovered | null {
  const walks = after.steel?.walks ?? [];
  if (walks.length === 0 || before.panels === after.panels) return null;
  const glass = glassOf(after);
  const was = glassOf(before);
  const covered = walks.flatMap((walk): WalkCoveredOne[] => {
    if (walk.kind === 'under') return [];
    const quads = glass.get(walk.on) ?? [];
    if (!lineCovered(walk.line, halfOf(walk), quads)) return [];
    const old = before.steel?.walks.find((one) => one.id === walk.id);
    if (old !== undefined && lineCovered(old.line, halfOf(old), was.get(old.on) ?? [])) return [];
    return [{ id: walk.id, moves: moveOf(walk, after, quads) !== null }];
  });
  return covered.length === 0 ? null : { walks: covered };
}

/** A change of a walkway's path, and the walkways it leaves, as a lifeline is laid again along them. */
export interface WalkPathChange {
  readonly document: StudioDocument;
  readonly walks: readonly WalkId[];
}

/**
 * *Move the walkway*: the shortest move sideways off the glass, its way up with it; where no free place
 * stands near, it is taken out. `null` where it is not in the design.
 */
export function walkMovedOffGlass(document: StudioDocument, id: WalkId): WalkPathChange | null {
  const walk = document.steel?.walks.find((one) => one.id === id);
  if (walk === undefined) return null;
  const by = moveOf(walk, document, glassOf(document).get(walk.on) ?? []);
  if (by === null) {
    const gone = walkRemoved(document, id);
    return gone === null ? null : { document: gone, walks: [] };
  }
  const shift = (at: GroundPoint) =>
    savedPoint({ east: at.east + by.east, north: at.north + by.north });
  const next = walkChanged(document, id, (one) => ({
    ...one,
    line: one.line.map(shift),
    ...(one.up === undefined ? {} : { up: { ...one.up, at: shift(one.up.at) } }),
  }));
  return next === null ? null : { document: next, walks: [id] };
}

/** The stretches of a walkway under glass, as places along it, first to last. */
function stretchesOf(walk: SteelWalk, quads: readonly GroundPoint[][]): [number, number][] {
  const long = lengthOf(walk.line);
  const points = samplesOf(walk.line, SAMPLE_M);
  const step = long / Math.max(1, points.length - 1);
  const half = halfOf(walk);
  const out: [number, number][] = [];
  points.forEach((at, i) => {
    if (!underGlass(at, half, quads)) return;
    // A cut stands at the free point beside the glass, never between it and the glass.
    const from = Math.max(0, (i - 1) * step);
    const to = Math.min(long, (i + 1) * step);
    const last = out[out.length - 1];
    if (last !== undefined && from <= last[1] + 1e-9) last[1] = to;
    else out.push([from, to]);
  });
  return out;
}

/** Where cutting a walkway stands: the design, the end of its first stretch, and the stretches kept. */
interface Cutting {
  readonly document: StudioDocument | null;
  readonly end: number;
  /** The stretch before every glass cut so far, by its id; `null` once it went with the glass. */
  readonly first: WalkId | null;
  readonly kept: readonly WalkId[];
}

/**
 * One stretch under the glass taken out of the first stretch: the stretch past it stands as its own
 * walkway where it is long enough to walk on, and so does the stretch before it.
 */
function cutStretch(
  walk: SteelWalk,
  cutting: Cutting,
  [from, to]: readonly [number, number],
): Cutting {
  const { document, first, end } = cutting;
  if (document === null || first === null) return cutting;
  // A cut the walkway cannot take (too near an end, no room for the stretch past it) is no cut.
  const split = (now: StudioDocument, at: WalkId, m: number) => {
    const made = walkSplit(now, at, alongOf(walk.line, m).at, 'step');
    return 'refused' in made ? null : made;
  };
  const past = end - to >= PIECE_LEAST_M ? split(document, first, to) : null;
  const now = past?.document ?? document;
  const kept = past === null || past.id === null ? cutting.kept : [...cutting.kept, past.id];
  const under = from >= PIECE_LEAST_M ? split(now, first, from) : null;
  return {
    document: walkRemoved(under?.document ?? now, under?.id ?? first),
    end: from,
    first: under === null || under.id === null ? null : first,
    kept,
  };
}

/**
 * *Keep the panel*: each stretch of the walkway under the glass taken out, last first, so the walkway
 * keeps its id up to the first one and each stretch after the glass takes a new one. A piece shorter
 * than a walk goes with the glass. `null` where it is not in the design.
 */
export function walkCutAtGlass(document: StudioDocument, id: WalkId): WalkPathChange | null {
  const walk = document.steel?.walks.find((one) => one.id === id);
  if (walk === undefined) return null;
  const stretches = stretchesOf(walk, glassOf(document).get(walk.on) ?? []).reverse();
  const start: Cutting = { document, end: lengthOf(walk.line), first: id, kept: [] };
  const done = stretches.reduce((cutting, stretch) => cutStretch(walk, cutting, stretch), start);
  if (done.document === null) return null;
  return {
    document: done.document,
    walks: done.first === null ? done.kept : [done.first, ...done.kept],
  };
}

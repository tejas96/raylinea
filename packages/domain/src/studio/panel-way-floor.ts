import type { Roof } from './document';
import { type GroundBox, type GroundPoint, ringBox } from './ground';
import { objectsOf } from './objects-edit';
import { walkedUnder } from './panel-holds';
import type { Quad } from './panel-quads';
import { type RoomInput, standsUnderRow, thingRing } from './panel-room-blocks';
import { filledCells, panelCorners, panelSizeOf, rowLayOf } from './panel-rows';
import { edgeLinesOf, type WayUp } from './panel-way-edges';
import { eachNear, openAt, squareAt, type WayGrid, wayGrid } from './panel-way-grid';
import type { PanelKind, PanelRow } from './panels';
import { roofKindOf, standsOn } from './roof-kind';
import { objectKindOf, type SiteObject } from './site-objects';
import { readyOfRow } from './steel-row-ready';
import { boxThingsOn } from './wiring-things';

/**
 * The floor of one flat roof as a person meets it: what stands on it, where people step
 * onto it, and where they stand to reach a panel or a thing they serve.
 */

/** A person at a panel's side stands this near it, their middle counted. */
export const PANEL_REACH_M = 0.45;
/** A person serves a thing from this near its side, past their own half width. */
const THING_REACH_M = 0.35;
/** A way up opens onto floor no farther than this from it. */
export const START_REACH_M = 4;

/** What stands on the floor: the things and the inverters, at their own size, and the roofs with walls on this one. */
function solidsOn(input: RoomInput, index: number): readonly Quad[] {
  const { document } = input;
  const roof = document.roofs[index] as Roof;
  const things = objectsOf(document)
    .filter((object) => object.on === roof.id)
    .map((object) => thingRing(object, 0));
  const boxes = boxThingsOn(document, roof.id).map(({ body }) => thingRing(body, 0));
  const rooms = document.roofs
    .filter((other) => standsOn(document, other) === index && roofKindOf(other) !== 'open_shed')
    .map((other) => other.corners);
  const holes = document.roofs
    .filter((other) => roofKindOf(other) === 'hole' && other.partOf === roof.id)
    .map((other) => other.corners);
  return [...things, ...boxes, ...rooms, ...holes];
}

/** The floor with everything but the panels on it, for a person `wideM` wide; `part`: that piece alone. */
export interface WayFloor {
  readonly grid: WayGrid;
  /** A square this near a panel or a thing is too near for the person's middle. */
  readonly halfM: number;
}

export function floorFor(
  input: RoomInput,
  index: number,
  wideM: number,
  part?: GroundBox,
): WayFloor {
  const roof = input.document.roofs[index] as Roof;
  const grid = wayGrid(ringBox(roof.corners), part);
  // A way just wide enough lies between the squares' middles: half a square is given back.
  const halfM = (wideM - grid.stepM) / 2;
  grid.shut.fill(1);
  eachNear(grid, roof.corners, 0, (i) => {
    grid.shut[i] = 0;
  });
  for (const line of edgeLinesOf(input, index)) {
    eachNear(grid, [line.from, line.to], line.keepM + halfM, (i) => {
      grid.shut[i] = 1;
    });
  }
  for (const solid of solidsOn(input, index)) {
    eachNear(grid, solid, halfM, (i) => {
      grid.shut[i] = 1;
    });
  }
  return { grid, halfM };
}

type Stands = (panel: number) => boolean;

/** The open squares round what a person steps out of, on every side of it. */
function roundOf({ grid, halfM }: WayFloor, { from }: WayUp, stands: Stands): number[] {
  const found: number[] = [];
  eachNear(grid, from, halfM + BESIDE_SQUARES * grid.stepM, (i) => {
    if (openAt(grid, i, stands)) found.push(i);
  });
  return found;
}
/** The squares beside a thing are within this many of those too near it. */
const BESIDE_SQUARES = 1.5;

/** The open square nearest to a place; none past `START_REACH_M`. */
function nearestOpen({ grid }: WayFloor, place: GroundPoint, stands: Stands): number[] {
  let best = -1;
  let far = START_REACH_M;
  for (let i = 0; i < grid.shut.length; i++) {
    if (grid.shut[i] === 1) continue;
    const at = squareAt(grid, i);
    const away = Math.hypot(at.east - place.east, at.north - place.north);
    if (away < far && openAt(grid, i, stands)) {
      far = away;
      best = i;
    }
  }
  return best < 0 ? [] : [best];
}

/**
 * The open squares at each place people come up: on every side of it that opens on the floor, so a side a
 * row closes off hides no other; the nearest one where none does.
 */
export const startsOf = (
  floor: WayFloor,
  places: readonly WayUp[],
  stands: Stands = () => true,
): number[] =>
  places.flatMap((place) => {
    const round = roundOf(floor, place, stands);
    return round.length > 0 ? round : nearestOpen(floor, place.at, stands);
  });

/** The squares a person stands on to reach something. */
function squaresAt(grid: WayGrid, ring: Quad, reachM: number): number[] {
  const found: number[] = [];
  eachNear(grid, ring, reachM, (i) => {
    if (grid.shut[i] === 0) found.push(i);
  });
  return found;
}

/** Where a person stands to reach a panel. */
export const besidePanel = ({ grid }: WayFloor, quad: Quad): readonly number[] =>
  squaresAt(grid, quad, PANEL_REACH_M);

/** Where a person `wideM` wide stands to serve a thing. */
export const besideServed = (
  { grid }: WayFloor,
  object: SiteObject,
  wideM: number,
): readonly number[] => squaresAt(grid, thingRing(object, 0), wideM / 2 + THING_REACH_M);

/** The things on the roof people come to serve. */
export const servedOn = (input: RoomInput, roof: Roof): readonly SiteObject[] =>
  objectsOf(input.document).filter(
    (object) => object.on === roof.id && standsUnderRow(objectKindOf(object.kind)),
  );

/** Which rows of a design, or only offered in it, are walked up to: not one a raised row or a frame holds over a head. */
export function walkedBesideIn({ document, panel }: Pick<RoomInput, 'document' | 'panel'>) {
  const readyOf = readyOfRow(document);
  return (row: Parameters<typeof readyOf>[0] & Pick<PanelRow, 'hold' | 'low'>): boolean =>
    !walkedUnder(row.hold, row.low.metres, readyOf(row)) &&
    row.low.metres < panel.walkUnderM - WALKED_UNDER_M;
}
/** A row this much lower than a frame people walk under is still walked beside. */
const WALKED_UNDER_M = 0.6;

/** The panels of some rows of a flat roof, each from above. */
export function cellsWalked(
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
): readonly { readonly row: string; readonly cell: number; readonly quad: Quad }[] {
  return rows.flatMap((row) => {
    const spec = kinds.find((kind) => kind.id === row.kind)?.spec;
    const size = spec === undefined ? null : panelSizeOf(spec, row.way);
    if (size === null) return [];
    const lay = rowLayOf(row, size);
    return filledCells(row).map((cell) => ({
      row: row.id,
      cell,
      quad: panelCorners(row, lay, cell),
    }));
  });
}

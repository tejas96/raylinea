import type { StudioDocument } from './document';
import { type GroundPoint, savedPoint } from './ground';
import { objectsOf } from './objects-edit';
import { panelSizeOf, type RowGround, rowCorners, rowLayOf } from './panel-rows';
import { thingBox } from './panel-thing-box';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import { GUIDE_REACH_M } from './roof-guide-spans';
import type { RoofFacts } from './roof-levels';
import { setbackLines } from './roof-setback';
import { boxThingsOn } from './wiring-things';

/**
 * A row in hand (`T-M05-004`, S25): what is round it, read once as it is taken up, and what pulls it
 * as it is dragged: the edge gap, another row's line, its column, the same gap as between the other
 * rows. How far it stands from what is next to it is `panel-work-distances.ts`'s.
 */

/** Two ways this near are one. */
const SAME_WAY_DEG = 1;
const RADIANS = Math.PI / 180;
const HALF = 0.5;
/** A line shorter than this pulls nothing. */
const SHORT_M = 0.3;
const SLACK_M = 1e-6;

/** The row's own axes on the ground: along it, and back from its low edge. */
interface Axes {
  readonly along: GroundPoint;
  readonly back: GroundPoint;
}

/** A box on those axes, from `u0` to `u1` along and from `v0` to `v1` back. */
interface Box {
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
}

export type HandSegment = readonly [GroundPoint, GroundPoint];

const axesOf = (turnDeg: number): Axes => {
  const out = { east: Math.sin(turnDeg * RADIANS), north: Math.cos(turnDeg * RADIANS) };
  return {
    // From the left as a person looks the way the low edge looks.
    along: { east: out.north, north: -out.east },
    back: { east: -out.east, north: -out.north },
  };
};
const on = (axis: GroundPoint, at: GroundPoint): number =>
  axis.east * at.east + axis.north * at.north;
const boxOf = (axes: Axes, corners: readonly GroundPoint[]): Box => {
  const [us, vs] = [corners.map((c) => on(axes.along, c)), corners.map((c) => on(axes.back, c))];
  return { u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) };
};
const at = (axes: Axes, u: number, v: number): GroundPoint => ({
  east: axes.along.east * u + axes.back.east * v,
  north: axes.along.north * u + axes.back.north * v,
});
const sidesOf = (ring: readonly GroundPoint[]): readonly HandSegment[] =>
  ring.map((corner, i): HandSegment => [corner, ring[(i + 1) % ring.length] as GroundPoint]);

/** What stands round a row in hand, read once when it is taken up. */
export interface HandRound {
  /** The middle of the row's table from its `at`, and the table's half size, on its own axes. */
  readonly axes: Axes;
  readonly halfU: number;
  readonly halfV: number;
  /** The other rows of its roof that look the same way. */
  readonly rows: readonly Box[];
  /** The edge gap's lines that run along the row, and those that run across it. */
  readonly alongs: readonly number[];
  readonly acrosses: readonly number[];
  /** What a distance is read to: the roof's edge, the other rows, the things on it. */
  readonly walls: readonly HandSegment[];
  /** The gaps between the rows as they stand, each once. */
  readonly gaps: readonly number[];
}

export interface HandInput {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly groundUnder: (row: PanelRow) => RowGround;
  /** The least way between two rows on a flat roof. */
  readonly wayM: number;
  /** The rows in hand with it: they go where it goes, so they never pull it. */
  readonly beside: ReadonlySet<string>;
}

const cornersOf = (input: HandInput, row: PanelRow): readonly GroundPoint[] | null => {
  const spec = panelsOf(input.document).kinds.find((kind) => kind.id === row.kind)?.spec;
  const size = spec === undefined ? null : panelSizeOf(spec, row.way);
  return size === null ? null : rowCorners(row, rowLayOf(row, size, input.groundUnder(row)));
};

const sameWay = (a: number, b: number): boolean => {
  const off = Math.abs((((a - b) % 180) + 180) % 180);
  return Math.min(off, 180 - off) <= SAME_WAY_DEG;
};

/** The lines of some rings that run one way, as their place on the other axis. */
function linesOn(rings: readonly (readonly GroundPoint[])[], run: GroundPoint, place: GroundPoint) {
  return rings.flatMap(sidesOf).flatMap(([from, to]) => {
    const [e, n] = [to.east - from.east, to.north - from.north];
    const length = Math.hypot(e, n);
    const straight = Math.abs(e * run.east + n * run.north) / (length || 1);
    if (length < SHORT_M || straight < Math.cos(SAME_WAY_DEG * RADIANS)) return [];
    return [(on(place, from) + on(place, to)) * HALF];
  });
}

/** The gaps between rows that stand behind one another, to the centimetre, each once. */
function gapsBetween(rows: readonly Box[]): readonly number[] {
  const gaps = new Set<number>();
  for (const front of rows) {
    const behind = rows
      .filter((row) => row.v0 > front.v1 - SLACK_M && row.u0 < front.u1 && row.u1 > front.u0)
      .map((row) => row.v0 - front.v1);
    if (behind.length > 0) gaps.add(Math.round(Math.min(...behind) * 100) / 100);
  }
  return [...gaps];
}

/** Takes a row up: what is round it is read once, for every move after. */
export function handRoundOf(input: HandInput, row: PanelRow): HandRound | null {
  const { document, facts, wayM } = input;
  const index = document.roofs.findIndex(({ id }) => id === row.on);
  const roof = document.roofs[index];
  const own = cornersOf(input, row);
  if (roof === undefined || own === null) return null;
  const axes = axesOf(row.turnDeg);
  const box = boxOf(axes, own);
  const others = panelsOf(document).rows.filter(
    ({ id, on: there }) => id !== row.id && there === row.on && !input.beside.has(id),
  );
  const placed = others.flatMap((each) => {
    const corners = cornersOf(input, each);
    return corners === null ? [] : [{ row: each, corners }];
  });
  const rows = placed
    .filter((each) => sameWay(each.row.turnDeg, row.turnDeg))
    .map(({ corners }) => boxOf(axes, corners));
  const rings = setbackLines(document, index, facts);
  // What stands lower than the row's low edge is under it, never beside it.
  const things = objectsOf(document).filter(
    (object) => object.on === row.on && object.height.metres > row.low.metres,
  );
  const boxes = boxThingsOn(document, row.on).filter(({ overM }) => overM > row.low.metres);
  return {
    axes,
    halfU: (box.u1 - box.u0) * HALF,
    halfV: (box.v1 - box.v0) * HALF,
    rows,
    alongs: linesOn(rings, axes.along, axes.back),
    acrosses: linesOn(rings, axes.back, axes.along),
    walls: [
      ...sidesOf(roof.corners),
      ...placed.flatMap(({ corners }) => sidesOf(corners)),
      ...things.flatMap((object) => sidesOf(thingBox(object, 0))),
      ...boxes.flatMap(({ kept }) => sidesOf(kept)),
    ],
    gaps: [
      ...new Set([...gapsBetween(rows), ...(row.hold === 'flat_on' ? [row.gap.metres] : [wayM])]),
    ],
  };
}

/** The nearest of some places within reach; the place itself where none is. */
function pulledTo(place: number, pulls: readonly number[], reachM: number) {
  let best: number | null = null;
  for (const pull of pulls) {
    const off = Math.abs(pull - place);
    if (off <= reachM && (best === null || off < Math.abs(best - place))) best = pull;
  }
  return { place: best ?? place, pulled: best !== null };
}

/** Where a row dragged to a place comes to stand, and the lines that pulled it there. */
export interface RowPulled {
  readonly at: GroundPoint;
  readonly lines: readonly HandSegment[];
}

/** A row dragged with its middle to `to`, pulled by what is within `reachM`. */
export function rowPulledAt(round: HandRound, to: GroundPoint, reachM: number): RowPulled {
  const { axes, halfU, halfV, rows, gaps } = round;
  const backs = [
    ...round.alongs.flatMap((line) => [line - halfV, line + halfV]),
    ...rows.flatMap((row) => [
      (row.v0 + row.v1) * HALF,
      ...gaps.flatMap((gap) => [row.v1 + gap + halfV, row.v0 - gap - halfV]),
    ]),
  ];
  const sides = [
    ...round.acrosses.flatMap((line) => [line - halfU, line + halfU]),
    ...rows.flatMap((row) => [row.u0 + halfU, row.u1 - halfU, (row.u0 + row.u1) * HALF]),
  ];
  const v = pulledTo(on(axes.back, to), backs, reachM);
  const u = pulledTo(on(axes.along, to), sides, reachM);
  // The line crosses the map, as the Roof step's do.
  const [wide, deep] = [GUIDE_REACH_M, GUIDE_REACH_M];
  return {
    at: savedPoint(at(axes, u.place, v.place)),
    lines: [
      ...(v.pulled
        ? [[at(axes, u.place - wide, v.place), at(axes, u.place + wide, v.place)] as const]
        : []),
      ...(u.pulled
        ? [[at(axes, u.place, v.place - deep), at(axes, u.place, v.place + deep)] as const]
        : []),
    ],
  };
}

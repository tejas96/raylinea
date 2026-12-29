import type { StudioDocument } from './document';
import { between, floorsOf, sidesOf, type Wall } from './drawing-edges';
import type { TablePlaced } from './drawing-placed';
import type { GroundPoint } from './ground';
import { insideRings, NearIndex } from './panel-quads';
import { rayMeets } from './panel-work-distances';
import type { HandSegment } from './panel-work-hand';
import { WAY_SLACK_M } from './panel-work-lines';
import type { RoofFacts } from './roof-levels';
import type { RoofScene } from './roof-scene';

/**
 * How far the tables of a design stand from what is next to them: another table, a thing, a wall, the edge of
 * the roof. A person walks there, or cannot.
 */

export interface TableGap {
  readonly table: number;
  readonly roof: number;
  /** What the table's side looks at. */
  readonly beside: Wall['beside'];
  /** The least of it. */
  readonly metres: number;
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  /** Each place looked at along the side, with what it meets: as far as the two stand side by side. */
  readonly across: readonly HandSegment[];
}

const wideOf = ([from, to]: HandSegment): number =>
  Math.hypot(to.east - from.east, to.north - from.north);

/** The place between two along a side where the gap is just so wide; `null` where it does not get there. */
function turnOf(a: HandSegment, b: HandSegment, wideM: number): HandSegment | null {
  const [from, to] = [wideOf(a), wideOf(b)];
  if (from < wideM === to < wideM) return null;
  const share = (wideM - from) / (to - from);
  return [between([a[0], b[0]], share), between([a[1], b[1]], share)];
}

/** Whether a gap is too narrow for a way so wide; one that misses it by a hair is not. */
export const isNarrow = ({ metres }: Pick<TableGap, 'metres'>, wayM: number): boolean =>
  metres < wayM - WAY_SLACK_M;

/** The ground of a gap where it is too narrow for a way: one ring for each stretch of it, from end to end. */
export function narrowOf({ across }: TableGap, wayM: number): readonly (readonly GroundPoint[])[] {
  const underM = wayM - WAY_SLACK_M;
  const runs: HandSegment[][] = [[]];
  across.forEach((pair, i) => {
    const last = across[i - 1];
    const turn = last === undefined ? null : turnOf(last, pair, underM);
    const narrow = wideOf(pair) < underM;
    if (turn !== null && narrow) runs.push([turn]);
    else if (turn !== null) runs.at(-1)?.push(turn);
    if (narrow) runs.at(-1)?.push(pair);
  });
  return runs
    .filter((run) => run.length > 1)
    .map((run) => [...run.map(([from]) => from), ...run.map(([, to]) => to).reverse()]);
}

/** Nothing further off is beside a table. */
const REACH_M = 3;
/** Two tables this near stand as one: nobody means to walk between them. */
const JOINED_M = 0.12;
/** Two gaps nearer to each other than this are one width; one less wide than this is none. */
const SAME_M = 0.005;
/** What is looked for along a side: a place each so many metres, and both its ends. */
const STEP_M = 0.25;
const CELL_M = 6;
interface Seen {
  readonly wall: Wall;
  readonly metres: number;
  readonly from: GroundPoint;
  readonly to: GroundPoint;
}

/** What each place along a side meets first, square to it. */
function seenFrom(side: HandSegment, near: Iterable<Wall>): readonly (Seen | null)[] {
  const [a, b] = side;
  const long = Math.hypot(b.east - a.east, b.north - a.north);
  if (long === 0) return [];
  const walls = [...near];
  const things = [...new Set(walls.flatMap(({ ring }) => (ring === undefined ? [] : [ring])))];
  // The corners run anticlockwise: out of the table is to the right of each side.
  const way = { east: (b.north - a.north) / long, north: -(b.east - a.east) / long };
  const steps = Math.max(2, Math.ceil(long / STEP_M));
  return Array.from({ length: steps + 1 }, (_, i) => {
    // Just inside the ends, so a side that only touches at a corner is not beside.
    const from = between(side, Math.min(0.995, Math.max(0.005, i / steps)));
    if (things.some((ring) => insideRings(from, [ring]))) return null;
    let first: Seen | null = null;
    for (const wall of walls) {
      const metres = rayMeets(from, way, wall.line);
      if (metres === null || metres > REACH_M || (first !== null && metres >= first.metres))
        continue;
      const to = { east: from.east + way.east * metres, north: from.north + way.north * metres };
      first = { wall, metres, from, to };
    }
    return first;
  });
}

/** A gap as a row sees it, with what it looks at. */
interface Looked extends TableGap {
  readonly by: string;
  readonly of: string;
}

/** The gaps of one side: each stretch of it that meets the same thing. */
function gapsAlong(table: TablePlaced, seen: readonly (Seen | null)[]): readonly Looked[] {
  const runs: Seen[][] = [];
  let last: Seen | null = null;
  for (const at of seen) {
    if (at !== null && at.wall.of === last?.wall.of) runs.at(-1)?.push(at);
    else if (at !== null) runs.push([at]);
    last = at;
  }
  return runs.flatMap((run): Looked[] => {
    const least = run.reduce((p, q) => (q.metres < p.metres - SAME_M ? q : p));
    // Read from the middle of a stretch that runs even: the number stands clear of the corners.
    const middle = run[Math.floor(run.length / 2)] as Seen;
    const { metres, from, to, wall } = middle.metres < least.metres + SAME_M ? middle : least;
    if (run.length < 2 || metres < SAME_M) return [];
    // Between two rows of one table it is no gap.
    if (wall.beside.is === 'table' && wall.beside.number === table.number) return [];
    return [
      {
        ...{ by: table.row.id, of: wall.of },
        ...{ table: table.number, roof: table.roof, beside: wall.beside },
        ...{ metres, from, to, across: run.map((at) => [at.from, at.to] as const) },
      },
    ];
  });
}

/**
 * A gap between two tables is seen from both, and unlike where one stands turned: it is told once, as the table
 * sees it that sees it narrower.
 */
function toldOnce(looked: readonly Looked[]): readonly TableGap[] {
  const pairOf = ({ by, of }: Looked) => [by, of].sort().join(' ');
  const told = new Map<string, Looked>();
  for (const gap of looked) {
    if (gap.beside.is !== 'table') continue;
    const best = told.get(pairOf(gap));
    const isBest =
      best === undefined ||
      gap.metres < best.metres - SAME_M ||
      (gap.by < best.by && gap.metres <= best.metres + SAME_M);
    if (isBest) told.set(pairOf(gap), gap);
  }
  return looked.flatMap((each) => {
    const { by, of: _of, ...gap } = each;
    if (gap.beside.is !== 'table') return [gap];
    const best = told.get(pairOf(each));
    return best?.by === by && best.metres >= JOINED_M ? [gap] : [];
  });
}

/** Every gap beside the tables of a design; between two tables once. */
export function tableGapsOf(
  document: StudioDocument,
  facts: RoofFacts,
  scene: Pick<RoofScene, 'prisms'>,
  tables: readonly TablePlaced[],
): readonly TableGap[] {
  return floorsOf(document, facts, scene).flatMap(({ roofs, walls }) => {
    const own = tables.filter(({ roof }) => roofs.includes(roof));
    if (own.length === 0) return [];
    const index = new NearIndex<Wall>(CELL_M);
    for (const wall of walls) index.add(wall.line, wall);
    own.forEach(({ ring, row, number }) => {
      for (const line of sidesOf(ring))
        index.add(line, { line, beside: { is: 'table', number }, of: row.id });
    });
    return toldOnce(
      own.flatMap((table) =>
        sidesOf(table.ring).flatMap((side) => {
          const near = [...index.near(side, REACH_M)].filter(({ of }) => of !== table.row.id);
          return gapsAlong(table, seenFrom(side, near));
        }),
      ),
    );
  });
}

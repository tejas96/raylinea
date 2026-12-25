import {
  type GroundPoint,
  type RoofFacts,
  type RoofName,
  roofNameOf,
  type StudioDocument,
  type StudioSteel,
} from '@raylinea/domain';
import {
  barCodeOf,
  floorAt,
  type P2,
  pointOf,
  roofSceneOf,
  roofsWorked,
  type SteelCorner,
  type SteelMade,
  type SteelRowAsk,
  type SteelSite,
  steelAsksOf,
  steelCornersOf,
  steelSiteOf,
} from '@raylinea/domain/studio-kernel';
import type { SteelCamera, SteelPlanSize, SteelPlanView, SteelPoint } from './steel-views-view';

/**
 * The steel on its roofs, as the leg plan and the walk read it: each table's tape corner
 * and the distances of its legs from it (`steelCornersOf`), and the floor under each point. Worked on
 * the page only while one of those views stands.
 */

/** Two lengths nearer than this read as one. */
const SAME_M = 0.005;

/** The roof sites, the tables and their corners of a design's steel, as the maker made it. */
export interface SteelGround {
  readonly site: SteelSite;
  readonly asks: readonly SteelRowAsk[];
  readonly corners: readonly SteelCorner[];
  /** The tables with legs that no corner of two walls reaches. */
  readonly none: readonly number[];
  /** The roofs whose tables have no leg. */
  readonly legless: readonly RoofName[];
}

/** The roofs with steel on them and not one leg. */
function leglessOf(document: StudioDocument, made: SteelMade): RoofName[] {
  const roofOf = new Map((document.panels?.rows ?? []).map((row) => [row.id, row.on]));
  const legs = new Map<string, number>();
  for (const row of made.rows) {
    const roof = roofOf.get(row.rows[0] ?? '');
    if (roof !== undefined) legs.set(roof, (legs.get(roof) ?? 0) + row.legs);
  }
  return document.roofs.flatMap(({ id }, index) =>
    legs.get(id) === 0 ? (roofNameOf(document, index) ?? []) : [],
  );
}

export function steelGroundOf(input: {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly latitude: number;
  readonly steel: StudioSteel;
  readonly made: SteelMade;
}): SteelGround {
  const { document, facts, steel, made } = input;
  const scene = roofSceneOf(document, facts, roofsWorked(document, facts, input.latitude));
  const site = steelSiteOf(document, facts, steel);
  const asks = steelAsksOf(document, scene, steel);
  const { corners, none } = steelCornersOf(made, site, asks);
  return { site, asks, corners, none, legless: leglessOf(document, made) };
}

export const askOf = (ground: SteelGround, row: number) =>
  ground.asks.find((ask) => ask.index === row);

/** The floor's height under a point of a table's roof; the table's own corner where it has none. */
function floorUpOf(ground: SteelGround, row: number, at: P2): number {
  const ask = askOf(ground, row);
  const deck = ask?.sides[0]?.table.deck;
  if (ask === undefined || deck === undefined) return 0;
  return floorAt(ground.site.roofs[ask.roof], deck, at[0], at[1]);
}

export const pointOn = (ground: SteelGround, row: number, at: P2): SteelPoint => ({
  east: at[0],
  north: at[1],
  upM: floorUpOf(ground, row, at),
});
export const plus = (a: P2, way: P2, k: number): P2 => [a[0] + way[0] * k, a[1] + way[1] * k];

/** A leg's foot, where the maker stood it: a leg's first point. */
function footOf(made: SteelMade, bar: number): P2 {
  const [east, north] = pointOf(made.bars.from, bar);
  return [east, north];
}

/**
 * The tape lengths of one cornered table: along the wall, in from it, on past its end, a diagonal. The
 * figures are the corner's own (`steelCornersOf`); each line ends on the leg's true foot. A length along
 * the wall lies on it here, with its place among the others: the screen stands each off the wall; so it
 * does lengths in from the wall that share one line.
 */
function sizesOf(ground: SteelGround, made: SteelMade, corner: SteelCorner): SteelPlanSize[] {
  const { at, alongWay, row, legs } = corner;
  const on = (p: P2) => pointOn(ground, row, p);
  const sizes: (SteelPlanSize & { along?: number })[] = [];
  const alongs: number[] = [];
  const ins: number[] = [];
  for (const leg of legs) {
    const foot = footOf(made, leg.bar);
    if (leg.from !== undefined) {
      const from = legs.find((other) => other.n === leg.from?.n);
      if (from === undefined) continue;
      const start = footOf(made, from.bar);
      const b = on(plus(start, alongWay, leg.from.more));
      sizes.push({ a: on(start), b, metres: leg.from.more, kind: 'on', leg: leg.n, from: from.n });
      continue;
    }
    if (!alongs.some((m) => Math.abs(m - leg.along) < SAME_M)) {
      const tier = alongs.length;
      alongs.push(leg.along);
      const b = on(plus(at, alongWay, leg.along));
      sizes.push({ a: on(at), b, metres: leg.along, kind: 'along', leg: leg.n, tier });
    }
    if (!ins.some((m) => Math.abs(m - leg.in) < SAME_M)) {
      ins.push(leg.in);
      const wall = on(plus(at, alongWay, leg.along));
      sizes.push({
        a: wall,
        b: on(foot),
        metres: leg.in,
        kind: 'in',
        leg: leg.n,
        along: leg.along,
      });
    }
  }
  const square = corner.square;
  const withIns = inTiers(sizes);
  const p = legs.find((leg) => leg.n === square?.a);
  const q = legs.find((leg) => leg.n === square?.b);
  if (square !== null && p !== undefined && q !== undefined) {
    const [a, b] = [on(footOf(made, p.bar)), on(footOf(made, q.bar))];
    withIns.push({ a, b, metres: square.m, kind: 'diagonal', leg: q.n, from: p.n });
  }
  return withIns;
}

/**
 * Lengths in from the wall to legs on one line: each its own line beside it, the shortest on the line
 * itself, the next one place further off; a length alone on its line keeps it.
 */
function inTiers(sizes: readonly (SteelPlanSize & { readonly along?: number })[]): SteelPlanSize[] {
  const ins = sizes.filter((size) => size.kind === 'in');
  return sizes.map(({ along, ...size }) => {
    if (size.kind !== 'in' || along === undefined) return size;
    const line = ins.filter((other) => Math.abs((other.along ?? 0) - along) < SAME_M);
    if (line.length < 2) return size;
    const tier = line.filter((other) => other.metres < size.metres).length;
    return { ...size, tier };
  });
}

/** The tables a person steps through on the plan, by their row numbers: cornered or asking taps alike. */
export const planRowsOf = (ground: SteelGround): readonly number[] =>
  [...ground.corners.map((corner) => corner.row), ...ground.none].sort((a, b) => a - b);

/** The leg plan of one table, and the camera straight down on it. */
export function steelPlanOf(
  ground: SteelGround,
  made: SteelMade,
  at: number,
  tapped: GroundPoint | null,
): { readonly plan: SteelPlanView; readonly camera: SteelCamera } | null {
  const rows = planRowsOf(ground);
  const row = rows[at];
  if (row === undefined) return null;
  const corner = ground.corners.find((each) => each.row === row) ?? null;
  const base = { row, at, of: rows.length, tapped, legless: ground.legless };
  if (corner === null) {
    const feet = legFeetOf(made, row);
    const camera = downOn(feet, [1, 0], (p) => pointOn(ground, row, p));
    const legs = feet.map((p, i) => ({ n: i + 1, at: pointOn(ground, row, p) }));
    const none = { corner: null, off: null, back: null, sizes: [], start: null, taps: true };
    const plan = { ...base, ...none, legs };
    return camera === null ? null : { plan, camera };
  }
  const legs = corner.legs.map((leg) => ({
    n: leg.n,
    at: pointOn(ground, row, footOf(made, leg.bar)),
  }));
  const startLeg =
    corner.start === null ? undefined : corner.legs.find((leg) => leg.bar === corner.start?.bar);
  const start =
    startLeg === undefined
      ? null
      : {
          n: startLeg.n,
          at: pointOn(ground, row, footOf(made, startLeg.bar)),
          mm: corner.start?.blockMm ?? null,
        };
  const feet = corner.legs.map((leg) => footOf(made, leg.bar));
  const camera = downOn([...feet, corner.at], corner.alongWay, (p) => pointOn(ground, row, p));
  if (camera === null) return null;
  const plan: SteelPlanView = {
    ...base,
    corner: { letter: corner.letter, at: pointOn(ground, row, corner.at) },
    // The lengths along the wall stand off it on the side away from the table.
    off: { east: -corner.inWay[0], north: -corner.inWay[1] },
    // Lengths in from the wall on one line stand off it back towards the corner, away from the table.
    back: { east: -corner.alongWay[0], north: -corner.alongWay[1] },
    sizes: sizesOf(ground, made, corner),
    legs,
    start,
    taps: false,
  };
  return { plan, camera };
}

const LEG = barCodeOf('leg');

/** The feet of a table's legs, from the maker's bars: a leg's first point is its foot. */
export function legFeetOf(made: SteelMade, row: number): P2[] {
  const table = made.rows.find((each) => each.index === row);
  if (table === undefined) return [];
  const feet: P2[] = [];
  for (let i = table.bars[0]; i < table.bars[1]; i++) {
    if (made.bars.kind[i] !== LEG) continue;
    const [east, north] = pointOf(made.bars.from, i);
    feet.push([east, north]);
  }
  return feet;
}

/** The camera straight down on points, the way along them across the screen. */
function downOn(points: readonly P2[], way: P2, at: (p: P2) => SteelPoint): SteelCamera | null {
  if (points.length === 0) return null;
  const across: P2 = [-way[1], way[0]];
  const alongs = points.map((p) => p[0] * way[0] + p[1] * way[1]);
  const acrosses = points.map((p) => p[0] * across[0] + p[1] * across[1]);
  const [a0, a1] = [Math.min(...alongs), Math.max(...alongs)];
  const [c0, c1] = [Math.min(...acrosses), Math.max(...acrosses)];
  const [ma, mc] = [(a0 + a1) / 2, (c0 + c1) / 2];
  const middle: P2 = [way[0] * ma + across[0] * mc, way[1] * ma + across[1] * mc];
  return {
    kind: 'down',
    middle: at(middle),
    alongM: a1 - a0,
    acrossM: c1 - c0,
    turn: Math.atan2(way[1], way[0]),
  };
}

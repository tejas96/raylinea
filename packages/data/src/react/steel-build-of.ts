import {
  type PurlinSides,
  purlinSidesOf,
  STEEL_BUILD_PARTS,
  STEEL_BUILD_STEPS,
  STEEL_FASTENED_STEP,
  type SteelBarKind,
  type SteelBuildStep,
  type SteelPartLine,
  type SteelPartName,
} from '@raylinea/domain';
import {
  BAR_PART,
  barKindOf,
  castAnchorsOf,
  fastenedOf,
  pointOf,
  SPOT_PART,
  type SteelAnswered,
  type SteelMade,
  type SteelSpotKind,
  sizeAt,
  spotKindOf,
  steelFastenersOf,
} from '@raylinea/domain/studio-kernel';
import { buildDoesOf } from './steel-build-does';
import { buildJointsOf, fastenedAt, jointPartsOf } from './steel-build-joints';
import type { FloatList, SteelPartsDrawn, WholeList } from './steel-drawn';
import type { SteelBuildView } from './steel-views-view';

/**
 * How the steel is built, as the 3D shows it: each step of the order of work lights
 * its own parts over the steps done, counts them as Parts does — by the lines of Parts themselves,
 * so the two never differ — and says what it tightens with the torque of the pack's table. A step
 * with no part on this roof is left out.
 */

/** The step each line of Parts goes up in. */
const PART_STEP = new Map<SteelPartName, SteelBuildStep>(
  STEEL_BUILD_STEPS.flatMap((step) => STEEL_BUILD_PARTS[step].map((part) => [part, step] as const)),
);

/** The bars Parts counts in metres apart, by the line they stand on there. */
const BAR_METRES: Partial<Record<SteelBarKind, SteelPartName>> = { rod: 'rod', shield: 'shield' };

/**
 * The small parts Parts counts from the list rather than one by one: a plate comes welded to its leg,
 * an anchor is set in the slab under it as the leg stands — a J-bolt is cast in its block — a leg's
 * bolt goes up with the rafter it holds, a bolt through a panel with the clamps, a hanger bolt and a
 * fixing of a rail's foot with its foot. A clamp point with no rib is a mark, never built.
 */
const SPOT_LISTED: Partial<Record<SteelSpotKind, SteelBuildStep>> = {
  plate: 'legs',
  anchor: 'legs',
  bolt: 'rafters',
  brace_bolt: 'braces',
  panel_bolt: 'clamps',
  screw: 'feet',
  hanger: 'feet',
  purlin_screw: 'feet',
  j_hook: 'feet',
  coach_screw: 'feet',
};

const order = (step: SteelBuildStep | null) =>
  step === null ? Number.POSITIVE_INFINITY : STEEL_BUILD_STEPS.indexOf(step);
const barStep = (made: SteelPartsDrawn, i: number) => {
  const kind = barKindOf(made.bars.kind[i] as number);
  const part = kind === null ? null : (BAR_PART[kind] ?? BAR_METRES[kind] ?? null);
  return part === null ? null : (PART_STEP.get(part) ?? null);
};

/** Each small part's step; `cast`: the anchors that are J-bolts cast in their block (`castAnchorsOf`). */
const spotStepOf = (made: SteelPartsDrawn, cast: ReadonlySet<number>) => (i: number) => {
  const kind = spotKindOf(made.spots.kind[i] as number);
  if (kind === null) return null;
  if (kind === 'anchor' && cast.has(i)) return 'blocks';
  const part = SPOT_PART[kind];
  return part === null ? (SPOT_LISTED[kind] ?? null) : (PART_STEP.get(part) ?? null);
};

/** A part no step of the order of work puts up. */
const NO_STEP = -1;

/** Each bar's and each small part's step, by its place in the order of work, worked out once a steel. */
const stepsKnown = new WeakMap<
  SteelMade,
  { readonly bars: Int8Array; readonly spots: Int8Array }
>();
function stepsOf(made: SteelMade) {
  const known = stepsKnown.get(made);
  if (known !== undefined) return known;
  const spotStep = spotStepOf(made, castAnchorsOf(made));
  const at = (step: SteelBuildStep | null) => (step === null ? NO_STEP : order(step));
  const bars = new Int8Array(made.bars.count);
  for (let i = 0; i < made.bars.count; i++) bars[i] = at(barStep(made, i));
  const spots = new Int8Array(made.spots.count);
  for (let i = 0; i < made.spots.count; i++) spots[i] = at(spotStep(i));
  // A cleat, a joint plate and an inner sleeve go up with the bar they hold.
  for (const row of made.rows) {
    const holdsOf = fastenedOf(made, row);
    for (let i = row.spots[0]; i < row.spots[1]; i++) {
      const holds = holdsOf(i);
      if (holds !== null) spots[i] = at(STEEL_FASTENED_STEP[holds]);
    }
  }
  const steps = { bars, spots };
  stepsKnown.set(made, steps);
  return steps;
}

/** The steps this steel has, in the order of work: the panels always last. */
export function buildStepsOf(made: SteelMade): readonly SteelBuildStep[] {
  const { bars, spots } = stepsOf(made);
  const has = new Set<number>([order('panels')]);
  for (const one of bars) has.add(one);
  for (const one of spots) has.add(one);
  return STEEL_BUILD_STEPS.filter((step) => has.has(order(step)));
}

type Kept = (i: number) => boolean;

/** The places in a list a test keeps, in order, with each table's new range. */
function keptOf(count: number, ranges: readonly (readonly [number, number])[], kept: Kept) {
  const at: number[] = [];
  const rows = ranges.map(([from, to]): [number, number] => {
    const start = at.length;
    for (let i = from; i < to && i < count; i++) if (kept(i)) at.push(i);
    return [start, at.length];
  });
  return { at, rows };
}

/** A list cut to the places kept, `stride` numbers a place. */
function cut<List extends WholeList | FloatList>(
  list: List,
  at: readonly number[],
  stride = 1,
): List {
  const out = new (list.constructor as new (n: number) => List)(at.length * stride);
  at.forEach((from, to) => {
    for (let k = 0; k < stride; k++) out[to * stride + k] = list[from * stride + k] as number;
  });
  return out;
}

/** The parts a test keeps, as the 3D draws them. */
export function partsKept(made: SteelPartsDrawn, bar: Kept, spot: Kept): SteelPartsDrawn {
  const bars = keptOf(
    made.bars.count,
    made.rows.map((row) => row.bars),
    bar,
  );
  const spots = keptOf(
    made.spots.count,
    made.rows.map((row) => row.spots),
    spot,
  );
  const b = made.bars;
  const s = made.spots;
  return {
    sizes: made.sizes,
    feet: made.feet,
    plates: made.plates,
    bars: {
      count: bars.at.length,
      kind: cut(b.kind, bars.at),
      size: cut(b.size, bars.at),
      from: cut(b.from, bars.at, 3),
      to: cut(b.to, bars.at, 3),
      up: cut(b.up, bars.at, 3),
      row: cut(b.row, bars.at),
      line: cut(b.line, bars.at),
      end: cut(b.end, bars.at),
      tentSide: cut(b.tentSide, bars.at),
    },
    spots: {
      count: spots.at.length,
      kind: cut(s.kind, spots.at),
      key: cut(s.key, spots.at),
      at: cut(s.at, spots.at, 3),
      up: cut(s.up, spots.at, 3),
      along: cut(s.along, spots.at, 3),
      long: cut(s.long, spots.at),
      row: cut(s.row, spots.at),
      line: cut(s.line, spots.at),
      end: cut(s.end, spots.at),
      tentSide: cut(s.tentSide, spots.at),
    },
    rows: made.rows.map(({ handLines }, k) => ({
      bars: bars.rows[k] ?? [0, 0],
      spots: spots.rows[k] ?? [0, 0],
      handLines,
    })),
  };
}

/**
 * The ground every table stands on, whole, and its parts' middle height: each step frames the rows
 * with the parts it puts up among them, never one table close up behind a parapet. `null`: nothing lit.
 */
function nearOf(made: SteelPartsDrawn, lit: SteelPartsDrawn) {
  if (lit.bars.count === 0 && lit.spots.count === 0) return null;
  let [west, east, south, north] = [Infinity, -Infinity, Infinity, -Infinity];
  let [low, high] = [Infinity, -Infinity];
  const take = (list: FloatList, i: number) => {
    const [e, n, u] = pointOf(list, i);
    [west, east, south, north] = [
      Math.min(west, e),
      Math.max(east, e),
      Math.min(south, n),
      Math.max(north, n),
    ];
    [low, high] = [Math.min(low, u), Math.max(high, u)];
  };
  for (let i = 0; i < made.bars.count; i++) {
    take(made.bars.from, i);
    take(made.bars.to, i);
  }
  for (let i = 0; i < made.spots.count; i++) take(made.spots.at, i);
  if (west > east) return null;
  return { box: { west, east, south, north }, upM: (low + high) / 2 };
}

/** The steps done before this one, in zinc, this one's own parts lit, and the ground to frame. */
export function buildDrawnOf(made: SteelMade, step: SteelBuildStep) {
  const now = order(step);
  const { bars, spots } = stepsOf(made);
  const lit = partsKept(
    made,
    (i) => bars[i] === now,
    (i) => spots[i] === now,
  );
  const before = (one: number | undefined) => one !== undefined && one !== NO_STEP && one < now;
  return {
    done: partsKept(
      made,
      (i) => before(bars[i]),
      (i) => before(spots[i]),
    ),
    lit,
    near: nearOf(made, lit),
  };
}

/** How the purlins the answer lists lie: by each one's section (`purlinSidesOf`). */
function purlinsOf({ list, made }: SteelAnswered): PurlinSides | null {
  const shapes = list.pieces.flatMap((piece) => {
    const shape = piece.kind === 'purlin' ? sizeAt(made, piece.size)?.shape : undefined;
    return shape === undefined ? [] : [shape];
  });
  return purlinSidesOf(shapes);
}

/** One step of how it is built: its parts from the lines of Parts (`lines`), bolts and torques. */
export function steelBuildOf(
  answer: SteelAnswered,
  lines: readonly SteelPartLine[],
  steps: readonly SteelBuildStep[],
  at: number,
  facts: { readonly cureDays: number; readonly coat: boolean; readonly weld: string },
): SteelBuildView | null {
  const step = steps[at];
  if (step === undefined) return null;
  const { list } = answer;
  const blocks = step === 'blocks' ? list.civil.blocks : 0;
  const holds = fastenedAt(step);
  return {
    step,
    at,
    of: steps.length,
    parts: [
      ...STEEL_BUILD_PARTS[step].flatMap((part) => lines.filter((line) => line.part === part)),
      ...(holds === null ? [] : steelFastenersOf(answer, holds)),
      ...jointPartsOf(list, step),
    ],
    does: buildDoesOf(answer.made, step),
    panels: null,
    ...buildJointsOf(list, step),
    weld: step === 'legs' && list.plates.length > 0 ? facts.weld : null,
    purlins: step === 'purlins' ? purlinsOf(answer) : null,
    cureDays: blocks > 0 ? facts.cureDays : null,
    coatCuts: blocks > 0 && facts.coat ? blocks : null,
    playing: false,
  };
}

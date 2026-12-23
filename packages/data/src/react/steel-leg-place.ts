import {
  type GroundPoint,
  lineFreeAt,
  MM_PER_M,
  type SteelMarketFacts,
  type SteelPick,
  type StudioDocument,
} from '@raylinea/domain';
import {
  barCodeOf,
  clashAt,
  dot3,
  flat3,
  legEndCode,
  legEndOf,
  minus3,
  plus3,
  type SteelMade,
  type SteelSite,
  times3,
  type V3,
} from '@raylinea/domain/studio-kernel';
import { linesIn, runAt, type TableAxis, tableAxisOf } from './steel-leg-of';
import type { SteelPlaced } from './steel-legs-view';
import { steelRowAt } from './steel-number-of';

/**
 * Where legs a finger places go: on the table it points at, at the free
 * place nearest along the row — the shortest way first, inside a run, clear of the other lines and of
 * what a foot may not stand on, never on a drain or a tank.
 */

const LEG = barCodeOf('leg');
/** A new line is looked for this far each step from where the finger points, the shortest way first. */
const PLACE_STEP_M = 0.05;
/** A finger this far past a table's front or back still points at it. */
const PLACE_REACH_M = 1;

/** How far a foot keeps from what it may not stand on, its own half beside: the frame's, else the market's. */
function footHalfOf(
  document: StudioDocument,
  made: SteelMade,
  table: number,
  facts: SteelMarketFacts,
) {
  const frame = steelRowAt(document, made, table)?.frame;
  const size = frame?.foot.sizeMm ?? facts.foot.block.sizeMm;
  const clear = frame?.rules.footClearM ?? facts.rules.footClearM;
  return Math.max(size[0], size[1]) / MM_PER_M / 2 + clear;
}

/** Whether every foot of a line moved to `at` stands clear of what it may not stand on. */
function feetClear(
  context: {
    readonly site: SteelSite;
    readonly document: StudioDocument;
    readonly made: SteelMade;
  },
  axis: TableAxis,
  line: number,
  at: number,
  half: number,
): boolean {
  const { site, document, made } = context;
  const lead = made.rows[axis.table]?.rows[0];
  const on = document.panels?.rows.find((row) => row.id === lead)?.on;
  const roof = site.roofs[document.roofs.findIndex((one) => one.id === on)];
  if (roof === undefined) return true;
  const by = times3(axis.along, at - (axis.laid.lines[line] ?? at));
  return axis.legs
    .filter((leg) => leg.line === line)
    .every((leg) => clashAt(roof, plus3(leg.base, by), half) === null);
}

/** The line of a table nearest a place along it. */
function nearestLine(axis: TableAxis, at: number): number {
  let best = 0;
  axis.laid.lines.forEach((one, i) => {
    if (Math.abs(one - at) < Math.abs((axis.laid.lines[best] ?? 0) - at)) best = i;
  });
  return best;
}

/** The run nearest a place along the row: a finger in a hole puts the legs in the run beside it. */
function nearestRun(axis: TableAxis, at: number): readonly [number, number] | null {
  const off = (run: readonly [number, number]) => Math.max(0, run[0] - at, at - run[1]);
  return [...axis.runs].sort((a, b) => off(a) - off(b))[0] ?? null;
}

/**
 * The table a finger points at, and where along it; `null` past every table. Only a table a hand's leg
 * lines place takes legs: a pergola's and a weights frame's posts stand on their own.
 */
function pointedAt(made: SteelMade, sight: (heightM: number) => GroundPoint | null) {
  let best: { axis: TableAxis; at: number; off: number } | null = null;
  for (let table = 0; table < made.rows.length; table++) {
    const axis = made.rows[table]?.handLines === true ? tableAxisOf(made, table) : null;
    const ground = axis === null ? null : sight(axis.origin[2]);
    if (axis === null || ground === null) continue;
    const move: V3 = minus3([ground.east, ground.north, axis.origin[2]], axis.origin);
    const across = dot3(move, flat3([axis.up[0], axis.up[1], 0]));
    const off = Math.max(0, -across, across - axis.deep);
    if (off > PLACE_REACH_M || (best !== null && off >= best.off)) continue;
    best = { axis, at: dot3(move, axis.along), off };
  }
  return best;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The free place for legs nearest where a finger points; `null` where none is free. */
export function legPlaceOf(input: {
  readonly made: SteelMade;
  readonly document: StudioDocument;
  readonly site: SteelSite;
  readonly facts: SteelMarketFacts;
  /** The picked leg a copy is made of; `null` for a new line. */
  readonly pick: SteelPick | null;
  readonly sight: (heightM: number) => GroundPoint | null;
}): SteelPlaced | null {
  const { made, document, site, pick } = input;
  const found = pointedAt(made, input.sight);
  if (found === null) return null;
  const { axis } = found;
  const run = runAt(axis, found.at) ?? nearestRun(axis, found.at);
  if (run === null) return null;
  const keep: readonly [number, number] = [run[0] + PLACE_STEP_M, run[1] - PLACE_STEP_M];
  const start = clamp(found.at, keep[0], keep[1]);
  const copied = pick !== null && pick.row === axis.table ? pick.line : null;
  const line = copied ?? nearestLine(axis, start);
  const half = footHalfOf(document, made, axis.table, input.facts);
  const lines = axis.laid.lines;
  const free = (at: number) =>
    at >= keep[0] &&
    at <= keep[1] &&
    lineFreeAt(lines, at, half * 2) &&
    feetClear({ site, document, made }, axis, line, at, half);
  const steps = Math.ceil((keep[1] - keep[0]) / PLACE_STEP_M);
  for (let k = 0; k <= steps; k++) {
    const at = [start + k * PLACE_STEP_M, start - k * PLACE_STEP_M].find(free);
    if (at === undefined) continue;
    const own = linesIn(axis, run);
    const prev = own.filter((one) => one < at).at(-1);
    const next = own.find((one) => one > at);
    return {
      table: axis.table,
      at: Math.round(at * MM_PER_M) / MM_PER_M,
      line,
      by: times3(axis.along, at - (lines[line] ?? at)),
      prevM: prev === undefined ? null : at - prev,
      nextM: next === undefined ? null : next - at,
    };
  }
  return null;
}

/**
 * The leg of a new line to pick once it is placed: the copied leg's end and side of a tent (its `nth`
 * among the line's legs of that end), else the line's first leg.
 */
export function placedPick(
  axis: TableAxis,
  placed: SteelPlaced,
  from: SteelPick | null,
): SteelPick | null {
  const line = axis.laid.lines.filter((one) => one < placed.at).length;
  const code =
    from === null || from.end === null
      ? axis.legs.find((one) => one.line === placed.line)?.end
      : legEndCode(from.end, from.mid);
  const leg = code === undefined ? null : legEndOf(code);
  if (leg === null) return null;
  const nth = from?.nth === undefined ? {} : { nth: from.nth };
  return { row: placed.table, line, ...leg, part: 'bar', kind: LEG, ...nth };
}

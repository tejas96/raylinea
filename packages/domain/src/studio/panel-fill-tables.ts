import type { FillFrame, FillGround, Runs } from './panel-fill-ground';
import { groundAt } from './panel-fill-ground';
import type { PanelSunMap } from './panel-sun-map';
import type { PanelRow } from './panels';
import { PANELS_ACROSS_MAX } from './panels';

/**
 * The tables the fill may lay and what each is worth on a stretch of free ground: its
 * panels, each worth the sun it gets, less what one more table costs to build.
 */

/** One line of panels of a table, seen from above. */
export interface TableTier {
  readonly way: PanelRow['way'];
  /** A panel along the row, and how deep it stands from above. */
  readonly alongM: number;
  readonly deepM: number;
  /** How far behind the table's front it starts. */
  readonly inM: number;
}

/** A table the fill may lay: its tiers, from the front one back. */
export interface TableKind {
  readonly form: 'row' | 'tent';
  readonly tiers: readonly TableTier[];
  readonly deepM: number;
  /** The way kept free before and behind its panels, counted in its depth. */
  readonly wayM: number;
  /** Its low and its high edge over the surface. */
  readonly lowM: number;
  readonly highM: number;
}

/** A table laid: which kind, and where, on the fill's own axes. */
export interface LaidTable {
  readonly kind: number;
  readonly from: number;
  readonly to: number;
  readonly front: number;
  /** Panels in each tier. */
  readonly counts: readonly number[];
  /** Where each tier's first panel starts. */
  readonly starts: readonly number[];
  readonly worth: number;
}

/** A table is worth this many panels less for each of its tiers: fewer, longer tables win. */
export const TABLE_COSTS = 0.5;
/** Rows are tried every centimetre up the roof. */
export const LINE_STEP_M = 0.01;
/** The sun along a band is read this often, and at this many depths. */
const SUN_STEP_M = 0.25;

/** The sun as the fill reads it: the mean over a stretch, and where a line is too shady. */
export interface SunLines {
  mean(v: number, from: number, to: number): number;
  shady(v: number): Runs;
}

const FULL_SUN: SunLines = { mean: () => 1, shady: () => [] };

/** The sun map turned to the rows: summed along each line once, so any stretch of it is one look. */
export function sunLinesOf(
  ground: FillGround,
  frame: FillFrame,
  map: PanelSunMap | null,
  least: number,
): SunLines {
  if (map === null || map.least >= 0.9999) return FULL_SUN;
  const cols = Math.ceil((ground.toU - ground.fromU) / SUN_STEP_M) + 1;
  const lines = new Map<number, { readonly sums: Float64Array; readonly shady: Runs }>();
  const lineOf = (v: number) => {
    const row = Math.round((v - ground.fromV) / SUN_STEP_M);
    const known = lines.get(row);
    if (known !== undefined) return known;
    const sums = new Float64Array(cols + 1);
    const shady: [number, number][] = [];
    for (let c = 0; c < cols; c++) {
      const u = ground.fromU + (c + 0.5) * SUN_STEP_M;
      const share = map.at(groundAt(frame, u, ground.fromV + row * SUN_STEP_M));
      sums[c + 1] = (sums[c] as number) + share;
      if (share >= least) continue;
      const from = ground.fromU + c * SUN_STEP_M;
      const last = shady.at(-1);
      if (last !== undefined && from - last[1] < 1e-9) last[1] = from + SUN_STEP_M;
      else shady.push([from, from + SUN_STEP_M]);
    }
    const line = { sums, shady };
    lines.set(row, line);
    return line;
  };
  const sumTo = (sums: Float64Array, u: number) => {
    const at = Math.min(cols, Math.max(0, (u - ground.fromU) / SUN_STEP_M));
    const below = Math.floor(at);
    const under = sums[below] as number;
    return under + ((sums[Math.min(cols, below + 1)] as number) - under) * (at - below);
  };
  return {
    mean: (v, from, to) => {
      const { sums } = lineOf(v);
      return to <= from ? 1 : (sumTo(sums, to) - sumTo(sums, from)) / ((to - from) / SUN_STEP_M);
    },
    shady: (v) => lineOf(v).shady,
  };
}

/** How tables are laid on a stretch. */
export interface TableRules {
  readonly gapM: number;
  /** A tier has at least this many panels. */
  readonly leastPanels: number;
  /**
   * Where the columns stand, so they line up from row to row: the start of one of them. `null`, each
   * table stands in the middle of its own stretch.
   */
  readonly columnAt: number | null;
}

/** Where a tier's panels may start on a stretch, and how many fit. */
function tierOn(tier: TableTier, rules: TableRules, from: number, to: number) {
  const pitch = tier.alongM + rules.gapM;
  const { columnAt } = rules;
  const start =
    columnAt === null ? from : columnAt + Math.ceil((from - columnAt) / pitch - 1e-6) * pitch;
  const fit = Math.floor((to - start + rules.gapM) / pitch + 1e-6);
  const count = Math.min(fit, PANELS_ACROSS_MAX);
  const length = count * pitch - rules.gapM;
  return { count, start: columnAt === null ? from + (to - from - length) / 2 : start, length };
}

/** The table of a kind that fits a free stretch; `null` where none does, or it is worth nothing. */
export function tableOn(
  kind: TableKind,
  at: { readonly kind: number; readonly front: number; readonly from: number; readonly to: number },
  rules: TableRules,
  sun: SunLines,
): LaidTable | null {
  const counts: number[] = [];
  const starts: number[] = [];
  let worth = 0;
  for (const tier of kind.tiers) {
    const laid = tierOn(tier, rules, at.from, at.to);
    if (laid.count < rules.leastPanels) return null;
    const middle = at.front + tier.inM + tier.deepM / 2;
    worth += laid.count * sun.mean(middle, laid.start, laid.start + laid.length) - TABLE_COSTS;
    counts.push(laid.count);
    starts.push(laid.start);
  }
  if (worth <= 0) return null;
  return { kind: at.kind, from: at.from, to: at.to, front: at.front, counts, starts, worth };
}

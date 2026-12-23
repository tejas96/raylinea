import type { FillGround, Runs } from './panel-fill-ground';
import {
  type LaidTable,
  LINE_STEP_M,
  type SunLines,
  type TableKind,
  type TableRules,
  tableOn,
} from './panel-fill-tables';

/**
 * The rows of a roof, one behind the other: every place a row's front may stand is
 * tried, every centimetre, and the best stack of them is found at once, not one row after another.
 * A roof with corners and notches may be parted, so each part gets its own row lines.
 */

export interface StackAsk {
  readonly ground: FillGround;
  /** The ground for the kinds that stand higher, by kind: a raised row may stand over a tank. */
  readonly groundOf: (kind: number) => FillGround;
  readonly kinds: readonly TableKind[];
  readonly rules: TableRules;
  readonly sun: SunLines;
  /** How far the table behind starts past the end of the one in front. */
  readonly betweenM: (front: TableKind, behind: TableKind) => number;
}

/** The stretches each kind of table finds free with its front on each line. */
export type Bands = readonly (readonly Runs[])[];

/** A stretch too short for two of the smallest panels is none, in metres. */
export const STRETCH_LEAST_M = 1;

const linesOf = ({ fromV, toV }: FillGround) => Math.max(0, Math.ceil((toV - fromV) / LINE_STEP_M));

/** Every stretch a table of each kind may stand on. */
export function bandsOf({ ground, groundOf, kinds, sun }: StackAsk): Bands {
  const lines = linesOf(ground);
  return kinds.map((kind, k) => {
    const own = groundOf(k);
    return Array.from({ length: lines }, (_, line) => {
      const front = ground.fromV + line * LINE_STEP_M;
      const shady = kind.tiers.flatMap((tier) => sun.shady(front + tier.inM + tier.deepM / 2));
      return own.freeIn(front, front + kind.deepM, STRETCH_LEAST_M, shady);
    });
  });
}

interface Choice {
  readonly tables: readonly LaidTable[];
  /** The kind and the line of the best row behind; −1 with none. */
  readonly nextKind: number;
  readonly nextLine: number;
}

/** The best stack of rows between two lines along the rows. */
export interface Stack {
  readonly worth: number;
  readonly tables: readonly LaidTable[];
}

/** The tables of one kind with their front on one line, between two ends. */
function tablesAt(
  ask: StackAsk,
  bands: Bands,
  kind: number,
  line: number,
  from: number,
  to: number,
) {
  const front = ask.ground.fromV + line * LINE_STEP_M;
  const tables: LaidTable[] = [];
  for (const [start, end] of bands[kind]?.[line] ?? []) {
    const s = Math.max(start, from);
    const e = Math.min(end, to);
    if (e - s < STRETCH_LEAST_M) continue;
    const one = { kind, front, from: s, to: e };
    const table = tableOn(ask.kinds[kind] as TableKind, one, ask.rules, ask.sun);
    if (table !== null) tables.push(table);
  }
  return tables;
}

/**
 * The best stack of rows on the stretch from `from` to `to`: worked from the back of the roof to its
 * front, so each line knows the best that can stand behind it.
 */
export function stackOf(ask: StackAsk, bands: Bands, from: number, to: number): Stack {
  const { kinds } = ask;
  const lines = linesOf(ask.ground);
  const steps = kinds.map((front) =>
    kinds.map((behind) =>
      Math.ceil((front.deepM + ask.betweenM(front, behind)) / LINE_STEP_M - 1e-6),
    ),
  );
  // The best stack whose first row is of a kind, with its front on a line or behind it.
  const best = kinds.map(() => new Float64Array(lines + 1));
  const own = kinds.map(() => new Float64Array(lines));
  const chosen = new Map<number, Choice>();
  for (let line = lines - 1; line >= 0; line--) {
    for (let k = 0; k < kinds.length; k++) {
      const tables = tablesAt(ask, bands, k, line, from, to);
      const mine = best[k] as Float64Array;
      let worth = 0;
      if (tables.length > 0) {
        const behind = bestBehind(best, steps[k] as readonly number[], line, lines);
        worth = tables.reduce((sum, table) => sum + table.worth, behind.worth);
        chosen.set(k * lines + line, { tables, nextKind: behind.kind, nextLine: behind.line });
      }
      (own[k] as Float64Array)[line] = worth;
      mine[line] = Math.max(mine[line + 1] as number, worth);
    }
  }
  return walked(best, own, chosen, lines);
}

/** The best row that may stand behind one with its front on `line`. */
function bestBehind(
  best: readonly Float64Array[],
  steps: readonly number[],
  line: number,
  lines: number,
) {
  let found = { worth: 0, kind: -1, line: -1 };
  for (let k = 0; k < best.length; k++) {
    const at = line + (steps[k] as number);
    if (at >= lines) continue;
    const worth = (best[k] as Float64Array)[at] as number;
    if (worth > found.worth) found = { worth, kind: k, line: at };
  }
  return found;
}

/** The stack read off from its first row back. */
function walked(
  best: readonly Float64Array[],
  own: readonly Float64Array[],
  chosen: ReadonlyMap<number, Choice>,
  lines: number,
): Stack {
  let kind = 0;
  for (let k = 1; k < best.length; k++) {
    if (((best[k] as Float64Array)[0] ?? 0) > ((best[kind] as Float64Array)[0] ?? 0)) kind = k;
  }
  const worth = best[kind]?.[0] ?? 0;
  const tables: LaidTable[] = [];
  let line = 0;
  while (kind >= 0 && ((best[kind] as Float64Array)[line] ?? 0) > 0) {
    const from = (best[kind] as Float64Array)[line] as number;
    while (((own[kind] as Float64Array)[line] as number) < from - 1e-9) line += 1;
    const choice = chosen.get(kind * lines + line);
    if (choice === undefined) break;
    tables.push(...choice.tables);
    kind = choice.nextKind;
    line = choice.nextLine;
  }
  return { worth, tables };
}

/** One more part of the roof costs this many panels: a part is cut only where it wins more. */
const PART_COSTS = 0.2;

/**
 * The best rows over the whole roof, parted at any of `cuts` (along the rows): each part keeps its
 * own row lines. With the two ends alone the roof is one part.
 */
export function partedStackOf(ask: StackAsk, bands: Bands, cuts: readonly number[]): Stack {
  const worths = cuts.map(() => Number.NEGATIVE_INFINITY);
  const from = cuts.map((): { readonly at: number; readonly stack: Stack } | null => null);
  worths[0] = 0;
  for (let b = 1; b < cuts.length; b++) {
    for (let a = 0; a < b; a++) {
      const stack = stackOf(ask, bands, cuts[a] as number, cuts[b] as number);
      const worth = (worths[a] as number) + stack.worth - (a === 0 ? 0 : PART_COSTS);
      if (worth <= (worths[b] as number) + 1e-9) continue;
      worths[b] = worth;
      from[b] = { at: a, stack };
    }
  }
  const tables: LaidTable[] = [];
  for (let b = cuts.length - 1; b > 0; b = from[b]?.at ?? 0) {
    tables.push(...(from[b]?.stack.tables ?? []));
  }
  return { worth: worths.at(-1) ?? 0, tables };
}

import { endsApartOf } from './frame-ends';
import { endsOf } from './panel-fill-beside';
import { type Bands, STRETCH_LEAST_M, type StackAsk } from './panel-fill-stack';
import { type LaidTable, LINE_STEP_M, type TableKind, tableOn } from './panel-fill-tables';

/**
 * What is left over, filled: a table is put wherever one still fits, and then each
 * table in turn is taken out to see whether others fill its ground better. It only ever keeps a
 * better layout. For the small roof, where each panel counts.
 */

/** A table is added where it is worth at least this many panels. */
const WORTH_LEAST = 0.45;
/** Taking a table out must win at least this much, or the layout stays. */
const WIN_LEAST = 0.2;
/** Lines tried for a left-over table: every third centimetre. */
const LINES_EACH = 3;
/** Most tables added to one layout, and most times one is taken out for others. */
const ADDED_MAX = 60;
const SWAPS_MAX = 8;

const worthOf = (tables: readonly LaidTable[]) =>
  tables.reduce((sum, table) => sum + table.worth, 0);

/** The stretches of a line the tables already there take from a kind whose front stands on it. */
function takenOn(ask: StackAsk, tables: readonly LaidTable[], kind: number, front: number) {
  const mine = ask.kinds[kind] as TableKind;
  return tables.flatMap((table): (readonly [number, number])[] => {
    const theirs = ask.kinds[table.kind] as TableKind;
    const clearBehind = front >= table.front + theirs.deepM + ask.betweenM(theirs, mine) - 1e-6;
    const clearInFront = front + mine.deepM + ask.betweenM(mine, theirs) <= table.front + 1e-6;
    if (clearBehind || clearInFront) return [];
    const [from, to] = endsOf(ask, table);
    const apartM = endsApartOf(ask.rules.gapM);
    return [[from - apartM, to + apartM]];
  });
}

/** What is left of a stretch between the parts already taken, in order along it. */
function stretchesLeft(
  [start, end]: readonly [number, number],
  taken: readonly (readonly [number, number])[],
): (readonly [number, number])[] {
  const left: (readonly [number, number])[] = [];
  let from = start;
  for (const [cutFrom, cutTo] of [...taken, [end, end] as const]) {
    const to = Math.min(cutFrom, end);
    if (to - from >= STRETCH_LEAST_M) left.push([from, to]);
    from = Math.max(from, cutTo);
    if (from >= end) break;
  }
  return left;
}

/** The best table one line still has room for. */
function bestOnLine(
  ask: StackAsk,
  bands: Bands,
  tables: readonly LaidTable[],
  kind: number,
  line: number,
): LaidTable | null {
  const runs = bands[kind]?.[line] ?? [];
  if (runs.length === 0) return null;
  const front = ask.ground.fromV + line * LINE_STEP_M;
  const taken = takenOn(ask, tables, kind, front).sort((a, b) => a[0] - b[0]);
  let best: LaidTable | null = null;
  for (const [from, to] of runs.flatMap((run) => stretchesLeft(run, taken))) {
    const at = { kind, front, from, to };
    const table = tableOn(ask.kinds[kind] as TableKind, at, ask.rules, ask.sun);
    if (table !== null && table.worth > (best?.worth ?? WORTH_LEAST)) best = table;
  }
  return best;
}

/** The layout with a table in every place one still fits, the best one first. */
function filled(ask: StackAsk, bands: Bands, tables: readonly LaidTable[]): readonly LaidTable[] {
  const now = [...tables];
  for (let added = 0; added < ADDED_MAX; added++) {
    let best: LaidTable | null = null;
    for (let kind = 0; kind < ask.kinds.length; kind++) {
      for (let line = 0; line < (bands[kind]?.length ?? 0); line += LINES_EACH) {
        const table = bestOnLine(ask, bands, now, kind, line);
        if (table !== null && table.worth > (best?.worth ?? WORTH_LEAST)) best = table;
      }
    }
    if (best === null) break;
    now.push(best);
  }
  return now;
}

/** The best layout this one becomes by filling what is left, and by giving up a table for others. */
export function polished(
  ask: StackAsk,
  bands: Bands,
  tables: readonly LaidTable[],
): readonly LaidTable[] {
  let now = filled(ask, bands, tables);
  for (let swaps = 0; swaps < SWAPS_MAX; swaps++) {
    const better = now
      .map((_, out) =>
        filled(
          ask,
          bands,
          now.filter((_table, i) => i !== out),
        ),
      )
      .find((next) => worthOf(next) > worthOf(now) + WIN_LEAST);
    if (better === undefined) return now;
    now = better;
  }
  return now;
}

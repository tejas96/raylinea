import { endsApartOf } from './frame-ends';
import type { StackAsk } from './panel-fill-stack';
import { type LaidTable, type TableKind, tableOn } from './panel-fill-tables';

/**
 * Tables side by side. The parts of a roof are filled each up to the line it was parted at,
 * and two stretches of one line may end at one corner, so two tables can meet there: they are drawn as far
 * apart as the ends of two frames need, each on its own stretch, and a panel goes only where the two have no room for that.
 */

/** Where a table's panels start and end along the row. */
export function endsOf(ask: StackAsk, table: LaidTable): readonly [number, number] {
  const kind = ask.kinds[table.kind] as TableKind;
  const { gapM } = ask.rules;
  const ends = kind.tiers.map(({ alongM }, i) => {
    const start = table.starts[i] as number;
    return [start, start + (table.counts[i] as number) * (alongM + gapM) - gapM] as const;
  });
  return [Math.min(...ends.map(([from]) => from)), Math.max(...ends.map(([, to]) => to))];
}

/** Whether neither of two tables stands a gap behind the other, so they need `endsApartOf` between their ends. */
function besideEachOther(ask: StackAsk, a: LaidTable, b: LaidTable): boolean {
  const [one, other] = [ask.kinds[a.kind] as TableKind, ask.kinds[b.kind] as TableKind];
  const gapM = (front: TableKind, behind: TableKind) =>
    Math.min(ask.betweenM(front, behind), ask.rules.gapM) - 1e-6;
  return (
    b.front < a.front + one.deepM + gapM(one, other) &&
    a.front < b.front + other.deepM + gapM(other, one)
  );
}

/** A table put down, its place in the list, and how far it may still go back along the row. */
interface PutDown {
  readonly place: number;
  table: LaidTable;
  backM: number;
}

/** The tables, in their order, with the room of two frame ends between any two whose ends meet. */
export function besideApart(ask: StackAsk, tables: readonly LaidTable[]): readonly LaidTable[] {
  const apartM = endsApartOf(ask.rules.gapM);
  const down: PutDown[] = [];
  const alongRow = tables.map((table, place) => ({ table, place }));
  for (const { table, place } of alongRow.sort((a, b) => a.table.from - b.table.from)) {
    const [start] = endsOf(ask, table);
    const before = down.filter((each) => besideEachOther(ask, each.table, table));
    let from = table.from;
    for (const each of before) {
      const end = endsOf(ask, each.table)[1];
      const by = Math.min(Math.max(0, end + apartM - start), each.backM);
      each.table = { ...each.table, starts: each.table.starts.map((at) => at - by) };
      each.backM -= by;
      from = Math.max(from, end - by + apartM);
    }
    const kind = ask.kinds[table.kind] as TableKind;
    const own =
      start >= from - 1e-9 ? table : tableOn(kind, { ...table, from }, ask.rules, ask.sun);
    if (own !== null) down.push({ place, table: own, backM: endsOf(ask, own)[0] - from });
  }
  return down.sort((a, b) => a.place - b.place).map(({ table }) => table);
}

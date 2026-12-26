import type { PanelPlaces } from '@raylinea/domain';
import type { PanelRowShown } from './panel-row-shown';

/** What a panel may be marked for (`PanelRowShown` says what each is). */
type Mark = keyof Pick<PanelRowShown, 'cut' | 'mates' | 'shut' | 'goes'>;

/** Some panels of some rows, by their row. */
export function byRow(panels: PanelPlaces): ReadonlyMap<string, ReadonlySet<number>> {
  const places = new Map<string, Set<number>>();
  for (const { row, cell } of panels) places.set(row, (places.get(row) ?? new Set()).add(cell));
  return places;
}

/** The rows with their panels marked; a row with none is the same object. */
export function withMarks(
  rows: readonly PanelRowShown[],
  marks: Partial<Readonly<Record<Mark, PanelPlaces>>>,
): readonly PanelRowShown[] {
  const placed = (Object.keys(marks) as Mark[]).map(
    (mark) => [mark, byRow(marks[mark] ?? [])] as const,
  );
  if (placed.every(([, places]) => places.size === 0)) return rows;
  return rows.map((row) => {
    const own = placed.flatMap(([mark, places]) => {
      const cells = places.get(row.id);
      return cells === undefined ? [] : [[mark, cells] as const];
    });
    return own.length === 0 ? row : { ...row, ...Object.fromEntries(own) };
  });
}

/** The panels of `some` that are not among `others`. */
export function placesWithout(some: PanelPlaces, others: PanelPlaces): PanelPlaces {
  const known = byRow(others);
  return some.filter(({ row, cell }) => known.get(row)?.has(cell) !== true);
}

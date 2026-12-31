import { MM_PER_M } from '../format/measurement';
import { THIN_M } from './drawing-steel-boxes';
import { grouped } from './grouped';
import { fixed, listed } from './program-std-lines';
import type { SteelSize } from './steel-frame';
import type { SteelBarKind } from './steel-parts';
import { type SectionNumbers, sectionNumbersOf } from './steel-section-numbers';

/** The sections of the steel as STAAD.Pro takes them. */

/** A bar with its section, by its number in the file. */
export interface StdBar {
  readonly number: number;
  readonly kind: SteelBarKind;
  readonly size: SteelSize | undefined;
}

export const numbersIn = (bars: readonly StdBar[]): readonly number[] =>
  bars.map(({ number }) => number);

/** An older STAAD.Pro reads no longer name of a section. */
const NAME_MOST = 12;

const MARKS: Readonly<Record<string, string>> = {
  ...{ c: 'C', u: 'U', z: 'Z', hat: 'H', angle: 'L', strut: 'S' },
};
const HOLLOW: ReadonlySet<string> = new Set(['square', 'box', 'rail']);

/** `C70X40X15X2`: a point is written `P`, as in `2P5`. */
function nameOf({ shape, h, b, t, lip }: SteelSize): string {
  const sizes = [h, b, ...(lip === undefined ? [] : [lip]), t].map((each) =>
    String(each).replace('.', 'P'),
  );
  return `${MARKS[shape] ?? 'X'}${sizes.join('X')}`;
}

/** Its numbers in millimetres, as a table of the engineer's own has them. */
const tableLine = (numbers: SectionNumbers): string =>
  [
    ...[numbers.areaMm2, numbers.highMm4, numbers.wideMm4, numbers.twistMm4],
    ...[numbers.shearHighMm2, numbers.shearWideMm2],
    ...[numbers.edgeHighMm * 2, numbers.edgeWideMm * 2],
  ]
    .map((each) => fixed(each, 2))
    .join(' ');

/** A rod or a cable: it has no section in the design, and is as thick as the 3D has it. */
export const isRound = (kind: SteelBarKind): boolean => kind === 'rod' || kind === 'cable';

const metres = (mm: number): string => fixed(mm / MM_PER_M, 5);

/** A closed section by its sizes, which the program knows; `null` for any other. */
function closedOf({ shape, h, b, t }: SteelSize): string | null {
  if (shape === 'pipe') return `TABLE ST PIPE OD ${metres(h)} ID ${metres(h - 2 * t)}`;
  if (!HOLLOW.has(shape)) return null;
  return `TABLE ST TUBE TH ${metres(t)} WT ${metres(b)} DT ${metres(h)}`;
}

/** The sections: tubes and pipes by their sizes, every other by its numbers in a table of the file's own. */
export function sectionsOf(bars: readonly StdBar[]) {
  const sizes = [...grouped(bars, ({ size }) => size)].flatMap(([size, own]) =>
    size === undefined ? [] : [{ size, list: numbersIn(own), numbers: sectionNumbersOf(size) }],
  );
  // Two sizes that differ in their weight or their grade alone are one section, for a table names each once.
  const byName = grouped(
    sizes.filter(({ size }) => closedOf(size) === null),
    ({ size }) => nameOf(size),
  );
  // The lightest first: the program picks from the top of a table.
  const open = [...byName]
    .map(([name, alike]) => ({
      ...{ name, numbers: (alike[0] as (typeof alike)[number]).numbers },
      list: alike.flatMap(({ list }) => list),
    }))
    .sort((a, b) => a.numbers.areaMm2 - b.numbers.areaMm2)
    .map((each, i) => ({
      ...each,
      name: each.name.length > NAME_MOST ? `SECTION${i + 1}` : each.name,
    }));
  const rods = numbersIn(bars.filter(({ size, kind }) => size === undefined && isRound(kind)));
  return {
    table: open.flatMap(({ name, numbers }) => [name, tableLine(numbers)]),
    property: [
      ...open.flatMap(({ name, list }) => listed(list, `UPTABLE 1 ${name}`)),
      ...sizes.flatMap(({ size, list }) => {
        const closed = closedOf(size);
        return closed === null ? [] : listed(list, closed);
      }),
      ...(rods.length === 0 ? [] : listed(rods, `PRIS YD ${THIN_M}`)),
    ],
    numbers: new Map(sizes.map(({ size, numbers }) => [size, numbers])),
  };
}

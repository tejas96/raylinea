import type { StudioDocument } from './document';
import { sizeWithin } from './drawing-letters';
import type { FootLoaded, LoadsSeen, TableKilos, TableLoaded } from './drawing-loads-seen';
import { boxDrawn, marksOf, wordsDrawn } from './drawing-pen';
import { ENGINEER_FILLS, type StandsOn } from './drawing-steel-words';
import { type Block, type Grid, type GridCell, type GridColumn, summed } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { roofAreaM2 } from './roof-free-ground';
import { roofNameOf } from './roof-names';

/** The lists of the weights, and the lines an engineer fills. */

export const isMade = (table: TableLoaded): table is TableLoaded & { readonly kilos: TableKilos } =>
  typeof table.kilos === 'object';

/** Below this a whole number says too little. */
const FEW = 10;

/** A sum as a list says it: one that lacks a part says that it is more, not a number that looks whole. */
export function sumOf(
  kg: number,
  lacks: boolean,
  says: string,
  { steel, unknown }: DrawingWords,
): GridCell {
  if (!lacks) return says;
  return { warns: kg > 0 ? steel.loads.tables.over(says) : unknown };
}

/** The number of kilos on each square metre. */
export const pressSaid = (kg: number, m2: number, { count }: DrawingWords): string => {
  const each = kg / m2;
  return count(each < FEW ? Math.round(each * 10) / 10 : Math.round(each));
};

/** Kilos on each square metre, as a list says them. */
const pressOf = (kg: number, m2: number, lacks: boolean, words: DrawingWords): GridCell =>
  m2 === 0 ? words.none : sumOf(kg, lacks, pressSaid(kg, m2, words), words);

/** A part of a table's kilos that nobody said. */
const lacksPart = ({ panelKnown, weights }: TableKilos): boolean => !panelKnown || weights === null;

/** Whether the sum of some tables is less than what stands there. */
const lacksSome = (tables: readonly TableLoaded[]): boolean =>
  tables.some((table) => !isMade(table) || lacksPart(table.kilos));

const kilosIn = (tables: readonly TableLoaded[]): readonly TableKilos[] =>
  tables.filter(isMade).map(({ kilos }) => kilos);

/** What a list of tables says of each one's legs, on a sheet whose plan has not all of them. */
function legsOfTables(feet: readonly FootLoaded[]): ReadonlyMap<number, readonly [number, number]> {
  const ends = new Map<number, readonly [number, number]>();
  for (const { table, kg } of feet) {
    const [least, most] = ends.get(table) ?? [kg, kg];
    ends.set(table, [Math.min(least, kg), Math.max(most, kg)]);
  }
  return ends;
}

/** Each table's kilos, and all of them in the last row; a part that no table has takes no column. */
export function tablesGrid(
  { tables, feet }: LoadsSeen,
  { legs, on }: { readonly legs: boolean; readonly on: StandsOn },
  words: DrawingWords,
): Grid {
  const { count, steel, unknown } = words;
  const { heads, title, perM2, least, most, noSteel, byEngineer } = steel.loads.tables;
  const kilos = kilosIn(tables);
  const parts = (['panels', 'steel', 'blocks', 'walks', 'weights'] as const).filter(
    (part) => part === 'panels' || part === 'steel' || kilos.some((one) => one[part] !== 0),
  );
  const lacks = (part: (typeof parts)[number], one: TableKilos) =>
    one[part] === null || (part === 'panels' && !one.panelKnown);
  const said = (part: (typeof parts)[number], one: TableKilos): GridCell =>
    lacks(part, one) ? { warns: unknown } : count(one[part] ?? 0);
  const ends = legs ? legsOfTables(feet) : null;
  const end = (head: string): GridColumn => ({ head, share: 1, side: 'end' });
  const columns: readonly GridColumn[] = [
    { head: heads.table, share: 0.8, side: 'start', bold: true },
    ...parts.map((part) => end(heads[part])),
    end(heads.all),
    end(perM2),
    ...(ends === null ? [] : [least(on), most(on)].map((head) => ({ ...end(head), share: 1.2 }))),
  ];
  const rows = tables.map(({ number, kilos: own }) => {
    if (typeof own !== 'object')
      return [count(number), { warns: own === 'no_steel' ? noSteel : byEngineer }];
    const feetOf = ends?.get(number);
    return [
      count(number),
      ...parts.map((part) => said(part, own)),
      sumOf(own.all, lacksPart(own), count(own.all), words),
      pressOf(own.all, own.planM2, lacksPart(own), words),
      ...(feetOf === undefined ? [] : feetOf.map(count)),
    ];
  });
  const some = tables.some((table) => !isMade(table));
  const whole = [
    heads.all,
    ...parts.map((part) => {
      const kg = summed(kilos, (one) => one[part] ?? 0);
      return sumOf(kg, some || kilos.some((one) => lacks(part, one)), count(kg), words);
    }),
    ...[summed(kilos, ({ all }) => all)].map((kg) =>
      sumOf(kg, lacksSome(tables), count(kg), words),
    ),
  ];
  return { title, columns, rows: tables.length > 1 ? [...rows, whole] : rows };
}

/** A roof's own area, and the kilos of the tables on it; `lacks`: they are more than that. */
export function roofKilos(
  document: StudioDocument,
  tables: readonly TableLoaded[],
  index: number,
): { readonly m2: number; readonly kg: number; readonly lacks: boolean } {
  const own = tables.filter(({ roof }) => roof === index);
  return {
    m2: roofAreaM2(document, index),
    kg: summed(kilosIn(own), ({ all }) => all),
    lacks: lacksSome(own),
  };
}

/** The roofs that carry the tables, each with all that stands on it. */
export function roofsGrid(
  document: StudioDocument,
  tables: readonly TableLoaded[],
  words: DrawingWords,
): Grid {
  const { title, heads } = words.steel.loads.roofs;
  const roofs = [...new Set(tables.filter(isMade).map(({ roof }) => roof))].sort((a, b) => a - b);
  return {
    title,
    columns: [
      { head: heads.roof, share: 1.6, side: 'start', bold: true },
      { head: heads.area, share: 1, side: 'end' },
      { head: heads.weight, share: 1, side: 'end' },
      { head: words.steel.loads.tables.perM2, share: 0.8, side: 'end' },
    ],
    rows: roofs.map((index) => {
      const name = roofNameOf(document, index);
      const { m2, kg, lacks } = roofKilos(document, tables, index);
      return [
        name === null ? words.none : words.roof(name),
        words.area(m2),
        sumOf(kg, lacks, words.steel.loads.kg(kg), words),
        pressOf(kg, m2, lacks, words),
      ];
    }),
  };
}

const HEAD_H = 13;
const FILL_H = 8.4;
const FILL_W = 44;

/** Lines with a box each, for a pen. */
export function fillBlock({ steel }: DrawingWords, onGround: boolean): Block {
  const { title, ground, ...fills } = steel.loads.fill;
  const lines = onGround ? { ...fills, slab: ground } : fills;
  return {
    h: HEAD_H + ENGINEER_FILLS.length * FILL_H,
    at: ({ x, y, w }) => {
      const top = y + HEAD_H - 4;
      return marksOf('table', [
        wordsDrawn(title, [x, y + 5], sizeWithin(title, 4.6, w), { bold: true }),
        boxDrawn(
          { ink: 'ink', wide: 0.3 },
          { x, y: top, w, h: ENGINEER_FILLS.length * FILL_H + 2 },
        ),
        ...ENGINEER_FILLS.flatMap((of, i) => {
          const at = top + 1 + i * FILL_H;
          return [
            wordsDrawn(lines[of], [x + 3, at + 5.4], sizeWithin(lines[of], 3.7, w - FILL_W - 9)),
            boxDrawn(
              { ink: 'sun', fill: 'paper', wide: 0.25 },
              { x: x + w - FILL_W - 3, y: at + 1, w: FILL_W, h: FILL_H - 2 },
            ),
          ];
        }),
      ]);
    },
  };
}

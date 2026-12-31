import { MM_PER_M } from '../format/measurement';
import { DRAWING_COLUMN } from './drawing-frame';
import {
  cornerBall,
  holderSign,
  type LegsPlan,
  type LegsShown,
  legDot,
  legSigns,
} from './drawing-legs-plan';
import { hasVaried, type SteelStood, type TableStood, tablesMade } from './drawing-legs-seen';
import type { StoodOn } from './drawing-legs-words';
import type { LoadsAsk } from './drawing-loads-facts';
import { tablesSaid } from './drawing-loads-plan';
import type { LoadsSeen } from './drawing-loads-seen';
import { linesDrawn, type Room } from './drawing-pen';
import { spanSaid } from './drawing-size-lines';
import {
  type Block,
  type Fact,
  factsBlock,
  type LegendRow,
  legendBlock,
  notesBlock,
} from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { LEG_ENDS, type SteelFoot } from './steel';
import { castM3At } from './steel-feet-blocks';
import { footAt, placesIn, spotFootKey } from './steel-maker';
import { CONCRETE_KG_M3 } from './steel-notes';

/** What stands beside the foundation layout: how many feet, their blocks and kilos, the signs, and how it is read. */

type Size = SteelFoot['sizeMm'];

/** The blocks under some tables, those of one size together, each with its kilos. */
function blocksOf(
  { tables, steel }: Pick<LoadsAsk, 'tables' | 'steel'>,
  numbers: ReadonlySet<number>,
): readonly { readonly size: Size; readonly kg: number; readonly many: number }[] {
  const { made } = steel;
  const kinds = new Map<string, { size: Size; kg: number; many: number }>();
  for (const { row, table } of tablesMade({ tables, steel })) {
    if (!numbers.has(table.number)) continue;
    for (const i of placesIn(row.spots)) {
      const [m3, foot] = [castM3At(made, i), footAt(made, spotFootKey(made.spots, i))];
      if (m3 === null || foot === undefined) continue;
      // A block that joined its neighbour's is as long as both.
      const long = Math.round((made.spots.long[i] as number) * MM_PER_M);
      const size = [long || foot.sizeMm[0], foot.sizeMm[1], foot.sizeMm[2]] as const;
      const had = kinds.get(size.join()) ?? { size, kg: Math.round(m3 * CONCRETE_KG_M3), many: 0 };
      kinds.set(size.join(), { ...had, many: had.many + 1 });
    }
  }
  return [...kinds.values()].sort((a, b) => b.many - a.many);
}

export function legsFacts(
  ask: LoadsAsk,
  stood: readonly TableStood[],
  { feet }: LoadsSeen,
  words: DrawingWords,
): Block {
  const { loads, span, legs } = words.steel;
  const { facts } = legs;
  const blocks = blocksOf(ask, new Set(stood.map(({ number }) => number)));
  const of = (on: StoodOn): readonly Fact[] => {
    const own = stood.filter((table) => table.on === on);
    const many = own.reduce((sum, table) => sum + table.feet.length, 0);
    const kilos = feet.flatMap(({ table, leg, kg }) =>
      leg === (on === 'legs') && own.some(({ number }) => number === table) ? [kg] : [],
    );
    return [
      ...(many === 0 ? [] : [[facts.many(on), words.count(many)] as const]),
      ...(kilos.length === 0 ? [] : [[facts.load(on), spanSaid(kilos, loads.kg, span)] as const]),
    ];
  };
  return factsBlock(legs.title(stood.some(({ on }) => on === 'legs') ? 'legs' : 'holders'), [
    ...of('legs'),
    ...blocks.map(({ size, kg, many }): Fact => [facts.block(...size), facts.blocks(many, kg)]),
    ...(blocks.length === 0 ? [] : [[facts.concrete, ask.concrete] as const]),
    ...of('holders'),
  ]);
}

/** The sign at the middle of its place in the legend. */
const amid = ({ x, y, w, h }: Room) => [x + w / 2, y + h / 2] as const;

export function legsLegend(
  stood: readonly TableStood[],
  { bars, dots }: Pick<LegsPlan, 'bars' | 'dots'>,
  words: DrawingWords,
): Block {
  const { legend } = words.steel.legs;
  const has = (is: (table: TableStood) => boolean, row: LegendRow) => (stood.some(is) ? [row] : []);
  const bar = (says: string): LegendRow => ({
    says,
    drawn: ({ x, y, w, h }) => [
      linesDrawn('panel', 0.35, [
        [
          [x, y + h / 2],
          [x + w, y + h / 2],
        ],
      ]),
    ],
  });
  const ball = (says: string, letter: string, full: boolean): LegendRow => ({
    says,
    drawn: (room) => cornerBall(letter, amid(room), full, room.h / 2),
  });
  const start = stood.find(({ from }) => from.of !== 'edge')?.from.letter;
  const edge = stood.find(({ from }) => from.of === 'edge')?.from.letter;
  return legendBlock(words.legend, [
    ...has(({ on }) => on === 'legs', {
      says: legend.leg,
      drawn: (room) => (dots ? [legDot(amid(room))] : legSigns([amid(room)], room.h * 0.8)),
    }),
    ...has(({ on }) => on === 'holders', {
      says: legend.holder,
      drawn: (room) => [holderSign(amid(room))],
    }),
    ...has(({ on }) => on === 'legs' && bars, bar(legend.purlin)),
    ...has(({ on }) => on === 'holders' && bars, bar(legend.rail)),
    ...(start === undefined ? [] : [ball(legend.start, start, true)]),
    ...(edge === undefined ? [] : [ball(legend.edge, edge, false)]),
  ]);
}

/** How the lists are read, what is not checked, and which tables have no place here. */
export function legsNotes(
  {
    stood,
    carried,
    left,
  }: Pick<LegsShown, 'stood'> & Pick<SteelStood, 'carried'> & { left: LoadsSeen['tables'] },
  { blocks, next, noBars }: { blocks: boolean; next: boolean; noBars: boolean },
  words: DrawingWords,
): Block {
  const { legs, loads } = words.steel;
  const { notes } = legs;
  const some = (is: (table: TableStood) => boolean, note: string) => (stood.some(is) ? [note] : []);
  const past = stood.filter((table) => table.past).map(({ number }) => number);
  const lacks = (why: 'no_steel' | 'by_engineer', says: (tables: string) => string) => {
    const numbers = left.flatMap(({ number, kilos }) => (kilos === why ? [number] : []));
    return numbers.length === 0 ? [] : [says(tablesSaid(numbers, words))];
  };
  const on = stood.some((table) => table.on === 'legs') ? 'legs' : 'holders';
  const ends = LEG_ENDS.filter((end) => stood.some(({ alike }) => alike.highM[end] !== null));
  return notesBlock(
    words.notes,
    [
      ...(next ? [notes.next] : []),
      ...[notes.places(on), notes.each(on)],
      ...some(({ from }) => from.of === 'walls', notes.walls),
      ...(past.length === 0 ? [] : [notes.past(tablesSaid(past, words))]),
      ...(ends.length === 0 ? [] : [notes.ends(ends), notes.heights(ends)]),
      ...some(({ from }) => Math.max(from.slope.along, from.slope.up) > 1, notes.slope),
      ...some(hasVaried, notes.varies(on)),
      ...(noBars ? [notes.noBars] : []),
      ...(blocks ? [notes.level, loads.notes.lift] : []),
      ...(carried.length === 0 ? [] : [notes.carried(tablesSaid(carried, words))]),
      ...lacks('no_steel', words.steel.ga.notes.noSteel),
      ...lacks('by_engineer', words.steel.ga.notes.byEngineer),
      words.unit,
    ],
    DRAWING_COLUMN.w,
  );
}

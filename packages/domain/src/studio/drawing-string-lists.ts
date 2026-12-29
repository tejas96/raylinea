import type { CableMarked } from './drawing-electric';
import { DRAWING_COLUMN } from './drawing-frame';
import { inputNumber } from './drawing-line-lists';
import type { Spot } from './drawing-marks';
import { linesDrawn, type Room, roundDrawn, wordsAmid } from './drawing-pen';
import { guardRow, numbersSaid } from './drawing-plan';
import {
  DOT_R,
  dashedOf,
  endDrawn,
  freePanelBox,
  inkOf,
  STRING_WIDE,
  unitDrawn,
} from './drawing-string-marks';
import type { StringPlaced } from './drawing-string-places';
import {
  type Block,
  type Fact,
  factsBlock,
  type Grid,
  gridBlock,
  type LegendRow,
  legendBlock,
  notesBlock,
  pairsGrid,
  stackHigh,
} from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import type { WiredAsk, WiringParts } from './wiring-parts';
import { stringVoltsOf } from './wiring-string-reads';

/** The column beside the string drawing. */

export interface StringColumnAsk {
  readonly strings: readonly StringPlaced[];
  readonly wired: WiredAsk;
  readonly parts: WiringParts;
  readonly cables: readonly CableMarked[];
  /** Its panels on no string. */
  readonly free: number;
  /** The strings of the design with no place on any sheet. */
  readonly unplaced: readonly number[];
  readonly has: Readonly<
    Record<'numbers' | 'fewNumbers' | 'optimisers' | 'units' | 'split' | 'guards', boolean>
  >;
}

/** What a string ends at, as its row says it. */
function endSaid({ goes, read }: StringPlaced, boxes: number, words: DrawingWords): string {
  const { line, strings } = words.electric;
  if (goes.to === 'inverter') return strings.input(inputNumber(read, boxes));
  const nth = goes.at === null ? null : String(goes.at);
  return goes.to === 'board' ? line.acBox(nth) : line.combiners(nth);
}

const stringFacts = (
  { strings, wired, cables }: StringColumnAsk,
  words: DrawingWords,
): readonly Fact[] =>
  strings.map((string) => {
    const { nth, panels } = string.read;
    const metres = cables[nth - 1]?.metres ?? null;
    const { strings: say, cable } = words.electric;
    return [
      say.row(nth, panels.length, endSaid(string, wired.read.boxes.length, words)),
      metres === null ? cable.lost : cable.metres(metres),
    ];
  });

/** More kinds of strings than these: the volts of the longest and of the shortest one alone. */
const VOLTS_MOST = 4;

/** Numbers with more letters than this have no room in a row. */
const NUMBERS_LONG = 16;
interface Alike {
  readonly nths: number[];
  readonly coldV: number;
  readonly panels: number;
}

/** The volts of the strings on the hottest and on the coldest day, strings alike in one row. */
function voltFacts({ strings }: StringColumnAsk, words: DrawingWords): readonly Fact[] {
  const { facts, strings: say } = words.electric;
  const alike = new Map<string, Alike>();
  for (const { read } of strings) {
    const volts = stringVoltsOf(read);
    if (volts === null) continue;
    const says = `${facts.volts(volts.hotV)}, ${facts.volts(volts.coldV)}`;
    const same = alike.get(says);
    if (same === undefined)
      alike.set(says, { nths: [read.nth], coldV: volts.coldV, panels: read.panels.length });
    else same.nths.push(read.nth);
  }
  const rows = [...alike].sort(([, a], [, b]) => b.coldV - a.coldV);
  const shown = rows.length <= VOLTS_MOST ? rows : [...rows.slice(0, 1), ...rows.slice(-1)];
  return shown.map(([says, { nths, panels }]) => {
    const numbers = numbersSaid(nths);
    return [numbers.length > NUMBERS_LONG ? say.hotColdEach(panels) : say.hotCold(numbers), says];
  });
}

/** More strings than these have one row together in the legend. */
const KEYS_MOST = 6;
const amid = ({ x, y, w, h }: Room): Spot => [x + w / 2, y + h / 2];

function stringLegend(ask: StringColumnAsk, words: DrawingWords): readonly LegendRow[] {
  const { strings, has, free } = ask;
  const { legend } = words.electric.strings;
  const { line, lists } = words.electric;
  const first = strings[0]?.read;
  const lined =
    (nth: number) =>
    ({ x, y, w, h }: Room) => [
      linesDrawn(
        inkOf(nth),
        STRING_WIDE,
        [
          [
            [x, y + h / 2],
            [x + w, y + h / 2],
          ],
        ],
        dashedOf(nth),
      ),
    ];
  const keys: readonly LegendRow[] =
    strings.length > KEYS_MOST && first !== undefined
      ? [{ says: legend.any, drawn: lined(first.nth) }]
      : strings.map(({ read: { nth, box } }) => ({
          says: box === null ? line.lines(`${nth}`, 1) : line.strings(`${nth}`, 1),
          drawn: lined(nth),
        }));
  const onBox = strings.find(({ goes }) => goes.to !== 'board')?.read;
  const onLine = strings.find(({ goes }) => goes.to === 'board')?.read;
  const ends = (['plus', 'minus', 'line'] as const).flatMap((end): readonly LegendRow[] => {
    const mine = end === 'line' ? onLine : onBox;
    return mine === undefined
      ? []
      : [{ says: legend[end], drawn: (room) => endDrawn(mine.nth, end, amid(room), 2.6, 'ink') }];
  });
  return [
    ...keys,
    ...ends,
    ...(has.numbers && first !== undefined
      ? [
          {
            says: legend.panel(first.nth, 1, first.box === null),
            drawn: (room: Room) => [wordsAmid(`${first.nth}.1`, amid(room), 3.4)],
          },
        ]
      : []),
    ...(has.units && onLine !== undefined
      ? [
          {
            says: lists.symbols.small,
            drawn: (room: Room) => [unitDrawn(amid(room), 4.4, inkOf(onLine.nth))],
          },
        ]
      : []),
    ...(has.optimisers
      ? [
          {
            says: lists.symbols.optimiser,
            drawn: (room: Room) => [
              roundDrawn({ ink: 'ink', fill: 'ink', wide: 0 }, amid(room), DOT_R),
            ],
          },
        ]
      : []),
    ...(free > 0 ? [{ says: legend.free, drawn: (room: Room) => [freePanelBox(room)] }] : []),
    ...(has.guards ? [guardRow(words.layout.guard)] : []),
  ];
}

function stringNotes(ask: StringColumnAsk, words: DrawingWords): readonly string[] {
  const { strings, wired, parts, free, unplaced, has } = ask;
  const { strings: say, notes: more } = words.electric;
  const { notes } = say;
  const onBox = strings.filter(({ goes }) => goes.to !== 'board');
  const nths = new Set(onBox.map(({ read }) => read.nth));
  const picks = wired.worked.strings.flatMap(({ nth, pick }) => (nths.has(nth) ? [pick.mm2] : []));
  const [size, ...others] = new Set(picks);
  const oneSize = size !== undefined && others.length === 0 && picks.length === nths.size;
  const boxed = parts.boxes.some(({ dcdb }) => dcdb !== null);
  const guessed = strings.flatMap(({ read, guessed: is }) => (is ? [read.nth] : []));
  return [
    ...(strings.length === 0 ? [] : [oneSize ? notes.cable(size) : notes.seeCables]),
    ...(onBox.length === 0
      ? []
      : [notes.marks([...nths].slice(0, 2)), notes.connectors, notes.together]),
    ...(strings.length > onBox.length ? [notes.marksLine] : []),
    ...(boxed && onBox.length > 0 ? [more.dcBox] : []),
    ...(guessed.length > 0 ? [notes.guessed(numbersSaid(guessed))] : []),
    ...(unplaced.length > 0 ? [notes.unplaced(numbersSaid(unplaced))] : []),
    ...(free > 0 ? [notes.free(free)] : []),
    ...(has.fewNumbers ? [notes.ends] : []),
    ...(has.split ? [notes.others] : []),
  ];
}

/** A row of a list that has many. */
const NARROW_ROW = 4.9;

/** The column, and what it has no room for. */
export function stringColumn(
  ask: StringColumnAsk,
  words: DrawingWords,
): { readonly blocks: readonly Block[]; readonly more: readonly Grid[] } {
  const say = words.electric.strings;
  const { strings } = ask;
  const facts = stringFacts(ask, words);
  const title = strings.every(({ goes }) => goes.to === 'board') ? say.lines : say.title;
  const volts = voltFacts(ask, words);
  const rest = [
    ...(volts.length === 0 ? [] : [factsBlock(say.volts, volts)]),
    legendBlock(words.legend, stringLegend(ask, words)),
    notesBlock(words.notes, stringNotes(ask, words), DRAWING_COLUMN.w),
  ];
  if (facts.length === 0) return { blocks: rest, more: [] };
  const grid = pairsGrid(title, facts);
  const fits = [factsBlock(title, facts), gridBlock(grid, NARROW_ROW)].find(
    (list) => stackHigh([list, ...rest]) <= DRAWING_COLUMN.h,
  );
  return fits === undefined
    ? { blocks: rest, more: [grid] }
    : { blocks: [fits, ...rest], more: [] };
}

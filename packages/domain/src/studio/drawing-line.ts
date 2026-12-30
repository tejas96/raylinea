import { cableGrid } from './drawing-cable-list';
import type { CableMarked, LinePart } from './drawing-electric';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { headingDrawn } from './drawing-heading';
import { type LineFactsAsk, lineFacts, supplyOf } from './drawing-line-facts';
import { type LineFitted, lineFitted } from './drawing-line-fit';
import { lineGrids, partsGrid } from './drawing-line-lists';
import { lineLegend, lineNotes } from './drawing-line-notes';
import { SIGNS_H, signsBlock } from './drawing-line-signs';
import type { CasePart, LineTail } from './drawing-line-tail';
import type { DrawingSheet, SheetMark } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { dcDutyOf, optimiserPart, partKey, partsCounted } from './drawing-parts';
import type { Room } from './drawing-pen';
import { isClear } from './drawing-room';
import {
  type Block,
  type Grid,
  gridBlock,
  legendBlock,
  notesBlock,
  stackHigh,
  stackOf,
} from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import type { Phased, WiringParts } from './wiring-parts';

/** E-02, the single line diagram: every way of the power from the panels to the street, and each part on it. */

export interface LineSheetAsk extends LineFactsAsk {
  readonly parts: WiringParts;
  readonly phased: readonly Phased[];
  readonly cables: readonly CableMarked[];
}

const TOP = DRAWING_BODY.y + 20;
const FOOT = DRAWING_BODY.y + DRAWING_BODY.h - 4;
const LEFT = DRAWING_BODY.x + 6;
/** The lists beside the diagram, where it leaves them the room. */
const LISTS: Room = { x: 196, y: TOP, w: 124, h: FOOT - TOP };

/** The rooms a diagram may take: beside the lists, or the whole body with the lists on sheets of their own. */
type Place = Room & { readonly beside: boolean };
const PLACES: readonly [Place, Place] = [
  { x: LEFT, y: TOP, w: LISTS.x - 6 - LEFT, h: FOOT - TOP, beside: true },
  { x: LEFT, y: TOP, w: DRAWING_BODY.x + DRAWING_BODY.w - 6 - LEFT, h: FOOT - TOP, beside: false },
];

/** Whether the plant is too large for the low voltage: more than one main board, or an inverter on none. */
export const needsTransformer = ({
  wired,
  parts,
}: Pick<LineSheetAsk, 'wired' | 'parts'>): boolean =>
  parts.mains.length > 1 ||
  wired.read.boxes.some(({ box }) => !parts.boards.some(({ from }) => from.includes(box.id)));

/** What the last way ends at. */
function tailOf({ wired, parts, site }: LineSheetAsk): LineTail {
  const { wiring } = wired;
  return {
    grid: parts.netMeter
      ? { volts: supplyOf({ wired, site })?.volts ?? null, meter: { is: 'net_meter' } }
      : null,
    surge: parts.atMeter ? { is: 'ac_surge', surge: parts.surge } : null,
    cases: parts.cases.map((each): CasePart => ({ is: 'case', ...each })),
    diesel: wiring.diesel === true,
    transformer: needsTransformer({ wired, parts }),
  };
}

/** The lists that stand beside the diagram, and those that need sheets of their own. */
function listsPlaced(
  grids: readonly Grid[],
  cables: Grid,
  { beside }: Place,
  words: DrawingWords,
): { readonly beside: readonly Block[]; readonly further: readonly Grid[]; readonly all: boolean } {
  if (!beside) return { beside: [], further: grids, all: false };
  const signs = signsBlock(words);
  const placed: Block[] = [];
  const further: Grid[] = [];
  const fits = (block: Block) => stackHigh([...placed, block, signs]) <= LISTS.h;
  for (const grid of grids) {
    const block = gridBlock(grid);
    if (fits(block)) placed.push(block);
    else further.push(grid);
  }
  const last = gridBlock(cables);
  const all = fits(last);
  return { beside: [...placed, ...(all ? [last] : []), signs], further, all };
}

/** Where the names and signs go under a diagram that has the whole body: at a side of its foot. */
const SIGNS_W = 94;
const SIGNS_ROOMS: readonly [Room, Room] = [
  { x: PLACES[1].x + PLACES[1].w - SIGNS_W, y: FOOT - SIGNS_H, w: SIGNS_W, h: SIGNS_H },
  { x: LEFT, y: FOOT - SIGNS_H, w: SIGNS_W, h: SIGNS_H },
];

/** The diagram, and the names and signs beside its foot; one that leaves them no room is drawn less high. */
function withSigns(
  fitted: (places: readonly [Place, ...Place[]]) => LineFitted<Place>,
  words: DrawingWords,
): { readonly drawn: LineFitted<Place>; readonly signs: readonly SheetMark[] } {
  const drawn = fitted(PLACES);
  if (drawn.place.beside) return { drawn, signs: [] };
  const block = signsBlock(words);
  const free = SIGNS_ROOMS.find((room) => isClear(drawn.marks, room));
  if (free !== undefined) return { drawn, signs: block.at(free) };
  const lower = { ...PLACES[1], h: PLACES[1].h - SIGNS_H - 4 };
  return { drawn: fitted([lower]), signs: block.at(SIGNS_ROOMS[0]) };
}

export function lineDrawing(ask: LineSheetAsk, words: DrawingWords): readonly DrawingSheet[] {
  const { wired, parts, phased, cables } = ask;
  const { line, lists } = words.electric;
  const counted = partsCounted(wired, parts, phased);
  const numbers = new Map(counted.map(({ part, number }) => [partKey(part), number]));
  const { optimisers } = wired.wiring;
  const tail = tailOf(ask);
  const fitted = (places: readonly [Place, ...Place[]]): LineFitted<Place> =>
    lineFitted(
      {
        ...{ making: { ask: wired, parts, phased, cables }, tail, words: line },
        numberOf: (part: LinePart | null) =>
          part === null ? null : (numbers.get(partKey(part)) ?? null),
        optimiser: optimisers === undefined ? null : optimiserPart(optimisers),
        atPanels: { is: 'dc_surge', surge: parts.surge, volts: dcDutyOf(wired).volts },
        acSurge: { is: 'ac_surge', surge: parts.surge },
      },
      places,
    );
  const { drawn, signs } = withSigns(fitted, words);
  const cableList = cableGrid(cables, words.electric.cable, false);
  const placed = listsPlaced(
    [partsGrid(counted, words), ...lineGrids(ask, words)],
    cableList,
    drawn.place,
    words,
  );
  const column = [
    ...lineFacts(ask, words),
    legendBlock(
      words.legend,
      lineLegend(
        counted,
        { together: drawn.together, strings: wired.read.strings.length > 0 },
        words,
      ),
      2,
    ),
    notesBlock(words.notes, lineNotes(ask, counted, words), DRAWING_COLUMN.w),
  ];
  const under = placed.all ? line.down : `${line.down}. ${lists.seeCables}`;
  return [
    {
      code: 'E-02',
      page: [
        ...headingDrawn(words.title('E-02'), under, { ...PLACES[1], y: DRAWING_BODY.y + 2 }),
        ...drawn.marks,
        ...signs,
        ...stackOf(placed.beside, LISTS),
        ...stackOf(column, DRAWING_COLUMN),
      ],
      views: [],
    },
    ...furtherSheets('E-02', placed.further, 3),
  ];
}

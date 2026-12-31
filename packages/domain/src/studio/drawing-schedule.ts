import type { MarketStandard, StandardAbout } from '../format/drawing-facts';
import { type BomGroupName, type BomPartName, COUNTED_STEPS } from './bom';
import { bomOf } from './bom-count';
import { bomWith } from './bom-with';
import type { StudioDocument } from './document';
import { cableGrid } from './drawing-cable-list';
import type { CableMarked } from './drawing-electric';
import type { CableWords, OrderedCable } from './drawing-electric-words';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { HEADING_H, headingDrawn } from './drawing-heading';
import type { DrawingMark, DrawingSheet } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { boxDrawn, linesDrawn, marksOf, type Room, wordsDrawn } from './drawing-pen';
import { numbersSaid } from './drawing-plan';
import {
  type Block,
  type Fact,
  factsBlock,
  type Grid,
  gridBlock,
  gridRowsIn,
  notesBlock,
  stackHigh,
  stackOf,
} from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import type { WiredAsk } from './wiring-parts';

/** The cable schedule: every cable with its mark, how its ends are marked on the site, and what is ordered. */

export interface ScheduleAsk {
  readonly document: StudioDocument;
  readonly wired: WiredAsk;
  readonly cables: readonly CableMarked[];
  readonly standards: readonly MarketStandard[];
}

const BODY: Room = {
  ...{ x: DRAWING_BODY.x + 6, y: DRAWING_BODY.y + 2 },
  ...{ w: DRAWING_BODY.w - 12, h: DRAWING_BODY.h - 6 },
};
const ORDER_W = 200;
/** A short list has higher rows. */
const ROW_MOST = 8.5;

/** The parts of a BOM that are cables, whatever their size. */
const CABLES: ReadonlySet<string> = new Set<`${BomGroupName}/${BomPartName}`>([
  ...(['dc/dc_red', 'dc/dc_black', 'dc/combiner_red', 'dc/combiner_black'] as const),
  ...(['dc/battery_red', 'dc/battery_black', 'ac/ac_cable'] as const),
  ...(['protection/earthing_cable', 'protection/gi_strip'] as const),
]);

/** The cables as the BOM orders them, with what a person changed there. */
function orderedOf({ document, wired }: ScheduleAsk): readonly OrderedCable[] {
  const bom = bomOf({ document, steel: null, walks: [], screw: null, wired });
  const shown = bomWith(bom, document.bom ?? {}, new Set(COUNTED_STEPS));
  return shown.groups
    .flatMap(({ lines }) => lines)
    .flatMap((line): OrderedCable[] => {
      if (line.from !== 'design' || !CABLES.has(line.line.part)) return [];
      if (line.name?.of !== 'part') return [];
      const { name, qty, wastage, by, order, unit, ownUnit, counts, labels } = line;
      const drawn = labels.find((label) => label.kind === 'size')?.drawn ?? null;
      return [{ name, qty, wastage, by, order, unit, ownUnit, counts, drawn }];
    });
}

function orderGrid(ordered: readonly OrderedCable[], { order: words, bought }: CableWords): Grid {
  const { title, heads } = words;
  return {
    title,
    columns: [
      { head: heads.cable, share: 2.2, side: 'start', bold: true },
      { head: heads.qty, share: 1, side: 'end' },
      { head: heads.wastage, share: 1, side: 'end' },
      { head: heads.order, share: 1.2, side: 'end', bold: true },
    ],
    rows: ordered.map(({ name, qty, wastage, order, unit, ownUnit, counts }) => [
      bought(name),
      ...[words.amount(qty, ownUnit), words.amount(wastage, ownUnit)],
      words.amount(counts ? order : 0, unit),
    ]),
  };
}

const CARD = { w: 90, h: 24, apart: 8, head: 9 } as const;
/** So many strings show how all of them are marked. */
const CARDS = 3;

/** How the two cables of a string are marked at both ends: the first strings, and the last. */
function cardsBlock({ wired }: ScheduleAsk, { marks }: CableWords): readonly Block[] {
  const strings = wired.read.strings.filter(({ box }) => box !== null).map(({ nth }) => nth);
  const shown =
    strings.length > CARDS ? [...strings.slice(0, CARDS - 1), ...strings.slice(-1)] : strings;
  if (shown.length === 0) return [];
  const card = (nth: number, x: number, y: number): readonly DrawingMark[] => [
    boxDrawn({ ink: 'thin', fill: 'head', wide: 0.25 }, { x, y, w: CARD.w, h: CARD.h }),
    ...(
      [
        ['size', y + 8, marks.plus(nth)] as const,
        ['ink', y + 16, marks.minus(nth)] as const,
      ] as const
    ).flatMap(([ink, row, says]) => [
      linesDrawn(ink, 1.6, [
        [
          [x + 5, row],
          [x + 52, row],
        ],
      ]),
      wordsDrawn(says, [x + 57, row + 1.4], 4, { bold: true }),
    ]),
  ];
  return [
    {
      h: CARD.head + CARD.h,
      at: ({ x, y }) =>
        marksOf('table', [
          wordsDrawn(marks.title, [x, y + 5.4], 4.2, { bold: true }),
          ...shown.flatMap((nth, i) => card(nth, x + i * (CARD.w + CARD.apart), y + CARD.head)),
        ]),
    },
  ];
}

/** By what the sizes are chosen. */
function rulesBlock({ wired, standards }: ScheduleAsk, { rules }: CableWords): Block {
  const { loss, strings } = wired.facts;
  const named = (about: StandardAbout, name: string): readonly Fact[] =>
    standards
      .filter((standard) => standard.about === about)
      .map(({ names }): Fact => [name, names.join(', ')]);
  const { hotC } = wired.wiring.air;
  return factsBlock(rules.title, [
    [rules.lossDc, rules.most(loss.dcPercent)],
    [rules.lossAc, rules.most(loss.acPercent)],
    [rules.hot, rules.hotRoof(hotC, strings.riseFrameC)],
    ...named('dc_cable', rules.solar),
    ...named('ac_cable', rules.copper),
    ...named('laying', rules.laying),
  ]);
}

/** Where the BOM no longer says what the drawings say. */
const changesSaid = (ordered: readonly OrderedCable[], { order, bought }: CableWords) =>
  ordered.flatMap(({ name, drawn, by, ownUnit, counts }) => {
    const said = bought(name);
    if (!counts) return [order.off(said)];
    return [
      ...(drawn === null ? [] : [order.drawn(said, drawn)]),
      ...(by === 0 ? [] : [order.byHand(said, order.amount(Math.abs(by), ownUnit), by > 0)]),
    ];
  });

/** What stands in none of the metres. */
function lostSaid({ read, cables }: WiredAsk, words: CableWords): readonly string[] {
  const cut = new Set(
    cables.strings.flatMap(({ string, jumpsLost }) => (jumpsLost > 0 ? [string] : [])),
  );
  const nths = read.strings.flatMap(({ string, nth }) => (cut.has(string.id) ? [nth] : []));
  const { lost } = cables.earth;
  return [
    ...(nths.length === 0 ? [] : [words.short(numbersSaid(nths))]),
    ...(lost.length === 0 ? [] : [words.noEarth(lost.length)]),
  ];
}

export function scheduleDrawing(ask: ScheduleAsk, words: DrawingWords): readonly DrawingSheet[] {
  const { cable } = words.electric;
  const ordered = orderedOf(ask);
  const all = cableGrid(ask.cables, cable, true);
  const cards = cardsBlock(ask, cable);
  const order = ordered.length === 0 ? [] : [gridBlock(orderGrid(ordered, cable))];
  const room = BODY.h - HEADING_H - stackHigh([...cards, ...order]) - 12;
  const fits = Math.min(all.rows.length, gridRowsIn(room));
  const high = room / (fits + 2);
  const table = gridBlock({ ...all, rows: all.rows.slice(0, fits) }, Math.min(ROW_MOST, high));
  const rest = { ...all, rows: all.rows.slice(fits) };
  const { heldEveryM } = ask.wired.facts.conduit;
  const notes = [
    ...lostSaid(ask.wired, cable),
    ...cable.notes(heldEveryM),
    ...changesSaid(ordered, cable),
  ];
  const top = BODY.y + HEADING_H;
  return [
    {
      code: 'E-07',
      page: [
        ...headingDrawn(words.title('E-07'), cable.under, BODY),
        ...table.at({ x: BODY.x, y: top, w: BODY.w }),
        ...stackOf(cards, { x: BODY.x, y: top + table.h + 5, w: BODY.w }),
        ...stackOf(order, {
          ...{ x: BODY.x, w: ORDER_W },
          y: top + table.h + 5 + stackHigh(cards) + (cards.length > 0 ? 6 : 0),
        }),
        ...stackOf(
          [rulesBlock(ask, cable), notesBlock(words.notes, notes, DRAWING_COLUMN.w)],
          DRAWING_COLUMN,
        ),
      ],
      views: [],
    },
    ...(rest.rows.length === 0 ? [] : furtherSheets('E-07', [rest], 3)),
  ];
}

import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { CARD_W, type Card, cardOf } from './drawing-holes-card';
import { type HoleKinds, holeDrawn, holeKindsOf } from './drawing-holes-kinds';
import type { DrawingSheet } from './drawing-marks';
import { isLegPiece, type ShopSeen, sectionOf } from './drawing-shop';
import { bareNotes, coatNotes, drawnMarks, drawnNote, namesOf } from './drawing-shop-notes';
import { type Block, factsBlock, legendBlock, notesBlock, stackOf, summed } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { holesTooNear } from './steel-holes-near';
import type { PieceMark } from './steel-piece-marks';

/** S-05, the fabrication drawing: each kind of piece with its holes, and how far each hole is from the left end. */

const X = DRAWING_BODY.x + 6;
const TOP = DRAWING_BODY.y + 5;
const ROOM_H = DRAWING_BODY.h - 7;
const BESIDE = 2;
const COLUMN_W = CARD_W + 8;

/** The pieces of one sheet, two side by side, with how far down each pair stands. */
interface CardPage {
  readonly marks: PieceMark[];
  readonly rows: { readonly y: number; readonly cards: readonly Card[] }[];
}

function pagesOf(
  marks: readonly PieceMark[],
  card: (mark: PieceMark) => Card,
): readonly CardPage[] {
  const pages: CardPage[] = [];
  let y = 0;
  for (let from = 0; from < marks.length; from += BESIDE) {
    const pair = marks.slice(from, from + BESIDE);
    const cards = pair.map(card);
    const h = Math.max(...cards.map((each) => each.h));
    let page = pages.at(-1);
    if (page === undefined || y + h > ROOM_H) {
      page = { marks: [], rows: [] };
      pages.push(page);
      y = 0;
    }
    page.marks.push(...pair);
    page.rows.push({ y, cards });
    y += h;
  }
  return pages;
}

/** What is said of the whole drawing, on its first sheet. */
function wholeNotes(shop: ShopSeen, words: DrawingWords): readonly string[] {
  const { notes } = words.steel.holes;
  return [notes.punch, ...coatNotes(shop, words), ...bareNotes(shop, words), notes.plates];
}

/** How the pieces of one sheet are read; `waits`: the pieces of it that an engineer draws a joint of. */
function readNotes(
  marks: readonly PieceMark[],
  waits: readonly PieceMark[],
  shop: ShopSeen,
  words: DrawingWords,
): readonly string[] {
  const { notes } = words.steel.holes;
  const near = marks.filter((mark) => holesTooNear(mark, shop.joints));
  const isOff = marks.some(({ holes }) => holes.some(({ acrossMm }) => acrossMm !== 0));
  return [
    ...(near.length === 0 ? [] : [notes.near(namesOf(near, shop, words))]),
    ...drawnNote(waits, shop, words),
    notes.left,
    ...(marks.some(isLegPiece) ? [notes.foot] : []),
    isOff ? notes.off : notes.middle,
  ];
}

const legendOf = (kinds: HoleKinds, words: DrawingWords): Block => {
  const { title, hole } = words.steel.holes.legend;
  return legendBlock(
    title,
    [...kinds.values()].map((kind) => ({
      says: `${kind.letter}: ${hole(kind.says)}`,
      drawn: ({ x, y, w, h }) => holeDrawn(kind, [x + w / 2, y + h / 2]),
    })),
  );
};

/** The fabrication drawing, on as many sheets as the pieces need; none where no piece has a hole. */
export function holesDrawing(shop: ShopSeen, words: DrawingWords): readonly DrawingSheet[] {
  const { made, marks, joints } = shop;
  const { count } = words.steel.holes;
  const drilled = marks.filter(({ holes }) => holes.length > 0);
  const kinds = holeKindsOf(drilled);
  const longestMm = Math.max(...drilled.map(({ cutMm }) => cutMm));
  const card = (mark: PieceMark) =>
    cardOf({ mark, section: sectionOf({ made }, mark.size), kinds, longestMm, joints }, words);
  const legend = legendOf(kinds, words);
  const waiting = drawnMarks(shop);
  return pagesOf(drilled, card).map((page, nth): DrawingSheet => {
    const facts = factsBlock(count.title, [
      [count.marks, words.sheetOf(page.marks.length, drilled.length)],
      [count.pieces, words.count(summed(page.marks, ({ bars }) => bars.length))],
      [
        count.holes,
        words.count(summed(page.marks, ({ bars, holes }) => bars.length * holes.length)),
      ],
    ]);
    // A piece with no hole stands on no sheet: the first one names it.
    const waits = waiting.filter(
      (mark) => page.marks.includes(mark) || (nth === 0 && mark.holes.length === 0),
    );
    const notes = [
      ...readNotes(page.marks, waits, shop, words),
      ...(nth === 0 ? wholeNotes(shop, words) : []),
    ];
    const column = [legend, facts, notesBlock(words.notes, notes, DRAWING_COLUMN.w)];
    return {
      ...{ code: 'S-05', views: [] },
      page: [
        ...page.rows.flatMap(({ y, cards }) =>
          cards.flatMap((each, i) => each.at([X + i * COLUMN_W, TOP + y])),
        ),
        ...stackOf(column, DRAWING_COLUMN),
      ],
    };
  });
}

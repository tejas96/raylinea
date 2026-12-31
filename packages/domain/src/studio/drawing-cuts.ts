import {
  type CutHeights,
  type CutPart,
  type CutPiece,
  type CutRow,
  type CutSection,
  cutPages,
  sectionsSeen,
} from './drawing-cuts-seen';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { sizeWithin, wordsWide } from './drawing-letters';
import type { DrawingMark, DrawingSheet, SheetMark, Spot } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { boxDrawn, CAPS, marksOf, type Room, wordsAmid, wordsDrawn } from './drawing-pen';
import { eachOnce, isLegPiece, type ShopSeen } from './drawing-shop';
import { bareNotes, coatNotes, drawnMarks, drawnNote, saidOfSome } from './drawing-shop-notes';
import { factsBlock, type Grid, gridBlock, notesBlock, stackHigh, stackOf } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { barKindOf, barSizeKey, placesIn, sizeAt } from './steel-maker';
import type { PieceMark } from './steel-piece-marks';

/** S-04, the cutting list: each way that a whole bar is cut, and how many bars are cut so. */

const X = DRAWING_BODY.x + 6;
const TOP = DRAWING_BODY.y + 4;
const BAR_W = 272;
const TIMES_X = X + BAR_W + 4;
const RIGHT = DRAWING_BODY.x + DRAWING_BODY.w - 4;
/** Rows as high as they read best; closer where they need more than one sheet. */
const ROOMY: CutHeights = { head: 10, row: 10.6, apart: 6, room: DRAWING_BODY.h - 8 };
const CLOSE: CutHeights = { ...ROOMY, row: 7.8, apart: 4 };
/** How much of its row a bar is high. */
const BAR_SHARE = 0.78;
const NAME = 5;
const MANY = 4.4;
const LETTERS = 3.7;
/** A piece too short for letters as large as these has its mark alone. */
const LEAST = 2.6;
const LINE = 0.25;
/** Between two pieces: a real cut is too thin to see. */
const CUT_W = 0.6;

/** A piece's mark and its length; in a short piece its mark alone, on end where even that is too wide. */
function pieceNamed({ number, mm }: CutPiece, { x, y, w, h }: Room): DrawingMark {
  const wide = w - 1;
  const whole = number === '' ? `${mm}` : `${number}: ${mm}`;
  const said = number !== '' && wordsWide(whole, LEAST) > wide ? number : whole;
  const look = { ink: 'paper', bold: true } as const;
  const [right, down] = [x + w / 2, y + h / 2];
  if (wordsWide(said, LEAST) <= wide)
    return wordsAmid(said, [right, down], sizeWithin(said, LETTERS, wide), look);
  const size = Math.min(LEAST, w / CAPS);
  const base: Spot = [right + (size * CAPS) / 2, down];
  return wordsDrawn(said, base, size, { ...look, from: 'middle', turnDeg: 90 });
}

/** One bar with its cuts, what is left of it, and how many are cut so. */
function rowDrawn(
  { pieces, n, barMm, over }: CutRow,
  { sawMm }: CutSection,
  [y, high]: readonly [y: number, high: number],
  { steel }: DrawingWords,
): readonly SheetMark[] {
  const scale = BAR_W / barMm;
  const h = high * BAR_SHARE;
  let x = X;
  const words: DrawingMark[] = [];
  const boxes = pieces.map((piece): DrawingMark => {
    const w = Math.max(piece.mm * scale - (over ? 0 : CUT_W), CUT_W);
    const room: Room = { x, y, w, h };
    x += (piece.mm + sawMm) * scale;
    words.push(pieceNamed(piece, room));
    return boxDrawn({ ink: piece.ink, fill: over ? 'warn' : piece.ink, wide: 0 }, room);
  });
  const times = steel.cuts.times(n);
  const size = sizeWithin(times, MANY, RIGHT - TIMES_X);
  const at: Spot = [TIMES_X, y + (h + size * CAPS) / 2];
  return [
    ...marksOf('steel', [
      boxDrawn({ ink: 'thin', fill: 'floor', wide: LINE }, { x: X, y, w: BAR_W, h }),
      ...boxes,
    ]),
    ...marksOf('number', [...words, wordsDrawn(times, at, size, { bold: true })]),
  ];
}

/** A section's name, the parts that are cut from it, and how many bars it takes. */
function headDrawn({ section, next, y }: CutPart, { steel }: DrawingWords): readonly SheetMark[] {
  const { cuts } = steel;
  const name = cuts.section(section.name, section.parts);
  // The count stands once, where the section begins: read twice it would be bought twice.
  const bars = next || section.bars === 0 ? '' : cuts.bars(section.bars, section.barM);
  const base = TOP + y + 6;
  const wide = RIGHT - X - wordsWide(bars, MANY) - 6;
  return marksOf('title', [
    wordsDrawn(name, [X, base], sizeWithin(name, NAME, wide), { bold: true }),
    ...(bars === '' ? [] : [wordsDrawn(bars, [RIGHT, base], MANY, { from: 'end' })]),
  ]);
}

function piecesGrid({ marks }: ShopSeen, { steel }: DrawingWords): Grid {
  const { title, heads } = steel.cuts.pieces;
  return {
    title,
    columns: [
      { head: heads.mark, share: 1, side: 'start', bold: true },
      { head: heads.mm, share: 1, side: 'end' },
      { head: heads.nos, share: 1, side: 'end', bold: true },
    ],
    rows: marks.map(({ name, cutMm, bars }) => [name, `${cutMm}`, `${bars.length}`]),
  };
}

/** What the small letter of a mark is, by two marks of this list. */
function lettersNote(marks: readonly PieceMark[], { steel }: DrawingWords): readonly string[] {
  const at = marks.findIndex(({ number }, i) => marks[i + 1]?.number === number);
  const [one, other] = at < 0 ? [] : marks.slice(at);
  return one === undefined || other === undefined
    ? []
    : [steel.cuts.notes.letters(one.name, other.name)];
}

/** Each width of the sections by the names of those that have it. */
const widthsOf = (sections: readonly CutSection[], of: 'sawMm' | 'restMm') =>
  eachOnce(sections.map((section) => section[of])).map(
    (mm) =>
      [
        mm,
        eachOnce(sections.flatMap((each) => (each[of] === mm ? [each.name] : []))).join(', '),
      ] as const,
  );

/** What is on this list and what is not; with no hole at all there is no fabrication drawing to say why. */
function otherNotes(shop: ShopSeen, words: DrawingWords): readonly string[] {
  const { made, marks } = shop;
  const { notes } = words.steel.cuts;
  const isNoSize = (bar: number) =>
    barKindOf(made.bars.kind[bar] ?? -1) === 'beam' &&
    sizeAt(made, barSizeKey(made.bars, bar)) === undefined;
  const noSize = made.rows.some(({ bars }) => placesIn(bars).some(isNoSize));
  return [
    notes.others,
    ...(noSize ? [notes.beams] : []),
    ...(marks.every(({ holes }) => holes.length === 0)
      ? [...drawnNote(drawnMarks(shop), shop, words), ...bareNotes(shop, words)]
      : []),
  ];
}

function notesOf(
  shop: ShopSeen,
  sections: readonly CutSection[],
  { next }: { /** So many sheets behind the bars list the pieces. */ readonly next: number },
  words: DrawingWords,
): readonly string[] {
  const { marks } = shop;
  const { notes, pieces } = words.steel.cuts;
  const over = sections.some(({ rows }) => rows.some((row) => row.over));
  const isSlotted = (mark: PieceMark) =>
    isLegPiece(mark) && mark.holes.some(({ slot }) => slot !== undefined);
  return [
    ...(next === 0 ? [] : [pieces.next(next)]),
    notes.mm,
    ...saidOfSome(widthsOf(sections, 'sawMm'), (mm) => notes.saw(`${mm}`), words),
    ...saidOfSome(
      widthsOf(sections, 'restMm').filter(([mm]) => mm > 0),
      (mm) => notes.rest(`${mm}`),
      words,
    ),
    ...(over ? [notes.over] : []),
    ...(marks.some(isSlotted) ? [notes.legs] : []),
    ...lettersNote(marks, words),
    ...coatNotes(shop, words),
    ...otherNotes(shop, words),
  ];
}

/** The cutting list on as many sheets as the ways of cutting need; none where no bar is cut. */
export function cutsDrawing(shop: ShopSeen, words: DrawingWords): readonly DrawingSheet[] {
  const { cuts } = words.steel;
  const sections = sectionsSeen(shop);
  if (sections.length === 0) return [];
  const roomy = cutPages(sections, ROOMY);
  const heights = roomy.length > 1 ? CLOSE : ROOMY;
  const pages = roomy.length > 1 ? cutPages(sections, CLOSE) : roomy;
  const whole = factsBlock(
    cuts.whole,
    sections.flatMap(({ name, bars, barM }) =>
      bars === 0 ? [] : [[name, cuts.bars(bars, barM)] as const],
    ),
  );
  const grid = piecesGrid(shop, words);
  const notes = (next: number) =>
    notesBlock(words.notes, notesOf(shop, sections, { next }, words), DRAWING_COLUMN.w);
  const beside = [whole, gridBlock(grid), notes(0)];
  const listed = stackHigh(beside) <= DRAWING_COLUMN.h;
  const further = listed ? [] : furtherSheets('S-04', [grid]);
  const column = stackOf(listed ? beside : [whole, notes(further.length)], DRAWING_COLUMN);
  const bars = pages.map(
    (parts): DrawingSheet => ({
      ...{ code: 'S-04', views: [] },
      page: [
        ...parts.flatMap((part) => [
          ...headDrawn(part, words),
          ...part.rows.flatMap((row, i) => {
            const y = TOP + part.y + heights.head + i * heights.row;
            return rowDrawn(row, part.section, [y, heights.row], words);
          }),
        ]),
        ...column,
      ],
    }),
  );
  return [...bars, ...further];
}

import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { WHOLE_M } from './drawing-ga-solid';
import { panelsReach } from './drawing-ga-views';
import { HEADING_H, headingDrawn } from './drawing-heading';
import { linesWithin, sizeWithin } from './drawing-letters';
import { tablesSaid } from './drawing-loads-plan';
import type { DrawingSheet, SheetMark } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { marksOf, type Room, roundDrawn, roundedBox, wordsAmid, wordsDrawn } from './drawing-pen';
import type { ShopSeen } from './drawing-shop';
import { boltsBlock, bringBlock, eachGrid, everyGrids, stepsNotes } from './drawing-steps-lists';
import { type SaysAsk, type StepLines, stepSaid } from './drawing-steps-says';
import { type StepsAsk, type StepUp, tableBuilt } from './drawing-steps-seen';
import { stepDrawn, stepView } from './drawing-steps-solid';
import { gridBlock, stackHigh, stackOf } from './drawing-tables';
import type { DrawingWords } from './drawing-words';

/** S-07, the assembly steps: how a crew builds one table, a small picture for each step. */

const EDGE = 4;
const APART = 3;
const DEEP = 2;
/** The most steps on a sheet, and how many stand side by side for so many. */
const EACH = 10;
const besideFor = (steps: number): number => (steps <= 6 ? 3 : steps <= 8 ? 4 : 5);
const TOP = DRAWING_BODY.y + 2 + HEADING_H;
const BOX_H = (DRAWING_BODY.y + DRAWING_BODY.h - TOP - EDGE / 2 - APART * (DEEP - 1)) / DEEP;
const IN = 3.5;
const HEAD_H = 11;
const PICTURE_H = 46;
const PICTURE_EDGE = 4;
const BALL = 3.2;
const TEXT = 3.35;
const TEXT_MIN = 2.3;
const TEXT_STEP = 0.15;
/** A line of it, for each unit of a letter's height. */
const LINE = 1.4;
/** The room between a picture and its words. */
const UNDER = 2;

/** What a step says, in lines: as large as its room lets it. */
function linesFor(
  { parts, acts }: StepLines,
  { wide, high }: { readonly wide: number; readonly high: number },
) {
  const linesAt = (size: number) =>
    [parts, acts].flatMap((said, i) =>
      said
        .flatMap((one) => linesWithin(one, size, wide))
        .map((line) => ({ line, look: i === 0 ? ({ bold: true } as const) : {} })),
    );
  let size = TEXT;
  while (size > TEXT_MIN && linesAt(size).length * size * LINE > high) size -= TEXT_STEP;
  return { lines: linesAt(size), size };
}

/** How high a row of the list of the tables may be, the best first. */
const LIST_ROWS_H = [5.7, 4.6, 4] as const;

/** One step in its box: its number and name, its picture, its parts and what a person does. */
function boxDrawnOf(
  up: StepUp,
  number: number,
  { box, picture }: { readonly box: Room; readonly picture: number },
  asked: SaysAsk,
  words: DrawingWords,
): readonly SheetMark[] {
  const own = asked.words;
  const wide = box.w - IN * 2;
  const name = own.step(up.step, up.does);
  const nameX = box.x + IN + BALL * 2 + 2.5;
  const { lines, size } = linesFor(stepSaid(up, asked), {
    wide,
    high: box.h - HEAD_H - picture - UNDER,
  });
  const middle = [box.x + IN + BALL, box.y + IN + BALL] as const;
  return [
    ...marksOf('panel', [roundedBox({ ink: 'thin', fill: 'paper', wide: 0.3 }, box, 2)]),
    ...stepDrawn(
      asked.built,
      up.step,
      stepView(asked.built, { x: box.x + IN, y: box.y + HEAD_H, w: wide, h: picture }),
      words.steel.exact,
    ),
    ...marksOf('number', [
      roundDrawn({ ink: 'ink', fill: 'paper', wide: 0.4 }, middle, BALL),
      wordsAmid(`${number}`, middle, 3.6, { bold: true }),
      wordsDrawn(
        name,
        [nameX, middle[1] + 1.7],
        sizeWithin(name, 4.6, box.x + box.w - IN - nameX),
        {
          bold: true,
        },
      ),
    ]),
    ...marksOf(
      'note',
      lines.map(({ line, look }, i) =>
        wordsDrawn(
          line,
          [box.x + IN, box.y + HEAD_H + picture + UNDER + size + i * size * LINE],
          size,
          look,
        ),
      ),
    ),
  ];
}

/** The assembly steps of the kind of table that the design has the most of; none where no table has steel. */
export function stepsDrawing(
  ask: StepsAsk & Pick<SaysAsk, 'cureDays' | 'isWired'>,
  shop: ShopSeen,
  words: DrawingWords,
): readonly DrawingSheet[] {
  const built = tableBuilt(ask, shop);
  if (built === null) return [];
  const own = words.steel.steps;
  const { cureDays, isWired } = ask;
  const asked: SaysAsk = { built, words: own, cureDays, isWired };
  const { steps, kind } = built;
  const beside = besideFor(Math.min(EACH, steps.length));
  const wide = (DRAWING_BODY.w - EDGE * 2 - APART * (beside - 1)) / beside;
  const { right } = panelsReach(kind);
  const grid = eachGrid(built, shop.made, words);
  const facts = [
    boltsBlock(built, words),
    bringBlock(built, words),
    stepsNotes(built, right[1] - right[0] <= WHOLE_M, words),
  ];
  const free = DRAWING_COLUMN.h - stackHigh(facts) - APART;
  // A long list of the tables has lower rows before it goes to a sheet of its own.
  const listed = LIST_ROWS_H.map((high) => gridBlock(grid, high));
  const list = listed.find((block) => stackHigh([block]) <= free) ?? null;
  const tables = tablesSaid(
    kind.placed.map(({ number }) => number),
    words,
  );
  const x = DRAWING_BODY.x + EDGE;
  // A low table leaves the room under its picture to the words.
  const room = { x: 0, y: 0, w: wide - IN * 2, h: PICTURE_H };
  const picture = Math.min(PICTURE_H, stepView(built, room).high + PICTURE_EDGE);
  const pages = Array.from({ length: Math.ceil(steps.length / EACH) }, (_, i) => i * EACH);
  return [
    ...pages.map(
      (from, nth): DrawingSheet => ({
        ...{ code: 'S-07', views: [] },
        page: [
          ...headingDrawn(own.title, own.under(tables), {
            ...{ x, y: DRAWING_BODY.y + 1, w: DRAWING_BODY.w - EDGE * 2 },
          }),
          ...steps.slice(from, from + EACH).flatMap((up, i) =>
            boxDrawnOf(
              up,
              from + i + 1,
              {
                picture,
                box: {
                  x: x + (i % beside) * (wide + APART),
                  y: TOP + Math.floor(i / beside) * (BOX_H + APART),
                  ...{ w: wide, h: BOX_H },
                },
              },
              asked,
              words,
            ),
          ),
          ...(nth === 0 ? stackOf(list === null ? facts : [list, ...facts], DRAWING_COLUMN) : []),
        ],
      }),
    ),
    // The list of the tables alone can be too long for the column.
    ...furtherSheets('S-07', [...(list === null ? [grid] : []), ...everyGrids(built, words)]),
  ];
}

import { DRAWING_INKS, DRAWING_PARTS, type DrawnSheet, type SheetMark } from './drawing-marks';
import type { Stored } from './roof-parts';

const isOf =
  <Word extends string>(words: readonly Word[]) =>
  (word: Stored<Word>): word is Word =>
    (words as readonly string[]).includes(word);

const isInk = isOf(DRAWING_INKS);
const isPart = isOf(DRAWING_PARTS);

function isDrawn(mark: SheetMark): boolean {
  if (!isPart(mark.of)) return false;
  if (mark.is === 'logo') return true;
  const fill = mark.is === 'words' ? undefined : mark.fill;
  return isInk(mark.ink) && (fill === undefined || isInk(fill));
}

/**
 * Whether this release knows all that the sheets name. A screen draws the rest plainly; a file is kept for good, so
 * none is made of a sheet that a later release has to draw.
 */
export const drawsWhole = (sheets: readonly DrawnSheet[]): boolean =>
  sheets.every(({ page, views, frame }) =>
    [...page, ...frame, ...views.flatMap(({ marks }) => marks)].every(isDrawn),
  );

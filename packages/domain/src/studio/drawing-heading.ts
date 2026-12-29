import { sizeWithin } from './drawing-letters';
import type { SheetMark } from './drawing-marks';
import { marksOf, type Room, wordsDrawn } from './drawing-pen';

/** How far down the name of a drawing reaches, with what stands under it. */
export const HEADING_H = 18;

/** The name of a drawing at the top left of its sheet, and one line on how it is read. */
export const headingDrawn = (
  title: string,
  under: string,
  { x, y, w }: Pick<Room, 'x' | 'y' | 'w'>,
): readonly SheetMark[] =>
  marksOf('title', [
    wordsDrawn(title, [x, y + 6.6], sizeWithin(title, 5.4, w), { bold: true }),
    wordsDrawn(under, [x, y + 12.4], sizeWithin(under, 3.9, w), { ink: 'soft' }),
  ]);

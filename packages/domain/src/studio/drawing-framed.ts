import { drawingFrame } from './drawing-frame';
import type { DrawingPage, DrawnSheet } from './drawing-marks';
import { marksOf } from './drawing-pen';
import type { DrawingHeadSaid, DrawingWords } from './drawing-words';

/** The scale of a sheet; where its views have different ones, each says its own. */
function scaleSaid({ views }: Pick<DrawingPage, 'views'>, words: DrawingWords): string {
  const [scale, ...others] = new Set(views.map((view) => view.scale));
  if (scale === undefined) return words.none;
  return others.length === 0 ? words.ratio(scale) : words.asShown;
}

/** The sheets of a set with their frames, for the people that `head` names. */
export function drawingsFramed(
  pages: readonly DrawingPage[],
  { stage, ...head }: DrawingHeadSaid,
  words: DrawingWords,
): readonly DrawnSheet[] {
  const { warns, madeWith, none } = words;
  const status = words.built.status(stage);
  return pages.map((page, i) => {
    const frame = drawingFrame({
      ...{ ...head, title: page.title, code: page.code, names: words.names },
      approved: head.approved(page.code),
      ...{ warns, status, madeWith, none },
      scale: scaleSaid(page, words),
      sheet: words.sheetOf(i + 1, pages.length),
    });
    return { ...page, frame: marksOf('frame', frame) };
  });
}

import { DRAWING_BODY } from './drawing-frame';
import { HEADING_H } from './drawing-heading';
import type { SheetMark, Spot } from './drawing-marks';
import { marksOf, type Room, shapesDrawn, wordsAmid } from './drawing-pen';
import { type PlanAsk, planExtent } from './drawing-plan';
import { type Extent, ringOn, scaleFor, viewIn } from './drawing-view';
import type { DrawingWords } from './drawing-words';

/** What stands beside the plan of a part of a site: the arrow, the bar, and where the sheet lies. */
export const SIDE_W = 44;
const TOP = DRAWING_BODY.y + HEADING_H;
/** As far as the plan of a part may go. */
export const PART_WINDOW: Room = {
  ...{ x: DRAWING_BODY.x + 3, y: TOP, w: DRAWING_BODY.w - 3 - SIDE_W },
  h: DRAWING_BODY.y + DRAWING_BODY.h - 3 - TOP,
};
/** A sheet with no key beside it goes to the edge. */
export const WHOLE: Room = { ...PART_WINDOW, w: DRAWING_BODY.w - 6 };
const inset = ({ x, y, w, h }: Room, by: number, down: number): Room => ({
  ...{ x: x + by, y: y + down, w: w - by * 2, h: h - down * 2 },
});
export const PART_ROOM = inset(PART_WINDOW, 9, 7);
export const WHOLE_ROOM = inset(PART_WINDOW, 18, 4);
const KEY: Room = {
  ...{ x: DRAWING_BODY.x + DRAWING_BODY.w - SIDE_W + 3, y: DRAWING_BODY.y + 44 },
  ...{ w: SIDE_W - 9, h: 34 },
};

/** Where a sheet of a part lies: the roofs, small, with a frame round what it shows. */
export function keyDrawn(
  { document }: Pick<PlanAsk, 'document'>,
  roofs: readonly number[],
  { upDeg, shown }: { readonly upDeg: number; readonly shown: Extent },
  words: DrawingWords,
): readonly SheetMark[] {
  const all = planExtent(document, roofs, upDeg);
  const key = viewIn(all, upDeg, scaleFor(all, KEY), KEY);
  const { right, up } = shown;
  const rings = roofs.flatMap((i) => {
    const roof = document.roofs[i];
    return roof === undefined ? [] : [ringOn(key, roof.corners)];
  });
  const frame: readonly Spot[] = [
    key.spot({ right: right[0], up: up[0] }),
    key.spot({ right: right[1], up: up[0] }),
    key.spot({ right: right[1], up: up[1] }),
    key.spot({ right: right[0], up: up[1] }),
  ];
  return rings.length === 0
    ? []
    : marksOf('legend', [
        wordsAmid(words.electric.strings.part, [KEY.x + KEY.w / 2, KEY.y - 4], 3.4, {
          ink: 'soft',
        }),
        shapesDrawn({ ink: 'soft', fill: 'floor', wide: 0.25 }, rings),
        shapesDrawn({ ink: 'ink', wide: 0.6 }, [frame]),
      ]);
}

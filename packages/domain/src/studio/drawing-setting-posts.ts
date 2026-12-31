import { sizeWithin } from './drawing-letters';
import { tablesSaid } from './drawing-loads-plan';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import {
  boxDrawn,
  linesDrawn,
  marksOf,
  type Room,
  roundDrawn,
  shapesDrawn,
  wordsDrawn,
} from './drawing-pen';
import type { PostKind } from './drawing-setting-seen';
import { gapsDrawn, LINE_M, linesOf } from './drawing-size-lines';
import { leadersDrawn } from './drawing-sizes';
import type { DrawingWords } from './drawing-words';

/** One table close up: each of its posts, from post to post, to the millimetre. */

const HEAD_H = 13;
/** For the lengths under the table and at its left. */
const UNDER_H = 13;
const LEFT_W = 18;
const POST = 1.8;
/** The mark of the first post of a row, and of the last: a ring with a cross. */
export const endSign = ([x, y]: Spot): readonly DrawingMark[] => [
  roundDrawn({ ink: 'earth', fill: 'paper', wide: 0.35 }, [x, y], 1.5),
  linesDrawn('earth', 0.3, [
    [
      [x - 2.4, y],
      [x + 2.4, y],
    ],
    [
      [x, y - 2.4],
      [x, y + 2.4],
    ],
  ]),
];

/** The table with its posts and the lengths between them, as large as its room allows. */
export function postsDrawn(
  { tables, posts, panels }: PostKind,
  room: Room,
  words: DrawingWords,
): readonly SheetMark[] {
  const { setting, exact, span } = words.steel;
  const title = setting.posts.title(tablesSaid(tables, words), posts.length);
  const all = [...posts, ...panels.flat()];
  const [bys, outs] = [all.map(({ by }) => by), all.map(({ out }) => out)];
  const [left, right] = [Math.min(...bys), Math.max(...bys)];
  const [low, high] = [Math.min(...outs), Math.max(...outs)];
  const inside = {
    ...{ x: room.x + LEFT_W, y: room.y + HEAD_H, w: room.w - LEFT_W - 4 },
    h: room.h - HEAD_H - UNDER_H,
  };
  const k = Math.min(inside.w / (right - left), inside.h / (high - low));
  const put = (by: number, out: number): Spot => [
    inside.x + (by - left) * k,
    inside.y + (high - out) * k,
  ];
  const front = linesOf(posts.filter(({ out }) => out < LINE_M).map(({ by }) => by));
  const deep = linesOf(posts.map(({ out }) => out));
  const [below, aside] = [put(left, low)[1] + 6, put(left, low)[0] - 6];
  const says = { says: exact, span };
  const sizes = [
    leadersDrawn([
      ...front.map((by): readonly [Spot, Spot] => [put(by, 0), [put(by, 0)[0], below]]),
      ...deep.map((out): readonly [Spot, Spot] => [put(0, out), [aside, put(0, out)[1]]]),
    ]),
    ...gapsDrawn(front, {
      ...{ ...says, at: (by) => [put(by, low)[0], below] },
      ...{ words: [inside.x, below + 4], wide: inside.w },
    }),
    ...gapsDrawn(deep, {
      ...{ ...says, at: (out) => [aside, put(left, out)[1]] },
      ...{ words: [aside - 2, inside.y + inside.h], wide: inside.h, turnDeg: -90 },
    }),
  ];
  return [
    ...marksOf('title', [
      wordsDrawn(title, [room.x, room.y + 4], sizeWithin(title, 4.4, room.w), { bold: true }),
      wordsDrawn(setting.posts.noScale, [room.x, room.y + 9], 3.4, { ink: 'soft' }),
    ]),
    ...marksOf('panel', [
      shapesDrawn(
        { ink: 'panel', fill: 'glass', wide: 0.25 },
        panels.map((ring) => ring.map(({ by, out }) => put(by, out))),
      ),
    ]),
    ...marksOf('size', sizes),
    ...marksOf('leg', [
      ...posts.map(({ by, out }) => {
        const [x, y] = put(by, out);
        const at = { x: x - POST / 2, y: y - POST / 2, w: POST, h: POST };
        return boxDrawn({ ink: 'ink', fill: 'ink', wide: 0 }, at);
      }),
    ]),
    ...marksOf('point', endSign(put(0, 0))),
  ];
}

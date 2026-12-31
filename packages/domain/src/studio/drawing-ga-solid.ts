import type { TableKind } from './drawing-ga-seen';
import { panelsReach, seenExtent } from './drawing-ga-views';
import type { SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, type Room } from './drawing-pen';
import { cornersTo, type SteelBox } from './drawing-steel-boxes';
import { fromFloorUp, type SteelSeen, seenFrom, steelDrawn } from './drawing-steel-looks';
import type { Across } from './drawing-view';
import { RADIANS } from './earth';
import type { V3 } from './steel-maker';

/** A kind of table in 3D, small, on no scale. */

/** A person stands before the right end of a table and a little over it. */
const AZIMUTH = 35 * RADIANS;
const OVER = 24 * RADIANS;
/** A longer table shows its right end alone, in metres. */
const WHOLE_M = 8;
const END_M = 5.5;
/** This share of the panels is only an outline, so the steel under them is seen. */
const OPEN = 0.4;

/** What of a box stands within the last metres of a table; a bar that runs along it is cut there. */
function cutAt(box: SteelBox, from: number): readonly SteelBox[] {
  const rights = box.corners.map(([right]) => right);
  const [least, most] = [Math.min(...rights), Math.max(...rights)];
  if (least >= from) return [box];
  const runsAlong = most - least > box.long * 0.9 && box.long > 0;
  if (most <= from || !runsAlong) return [];
  const cut = ([right, deep, high]: V3): V3 => [Math.max(right, from), deep, high];
  return [{ ...box, corners: cornersTo(box.corners, cut) }];
}

/** The table in 3D as large as its room lets it, some of its panels open; whether all of it is there. */
export function solidDrawn(
  { boxes }: Pick<TableKind, 'boxes'>,
  room: Room,
): { readonly whole: boolean; readonly marks: readonly SheetMark[] } {
  const { right } = panelsReach({ boxes });
  const whole = right[1] - right[0] <= WHOLE_M;
  const from = right[1] - END_M;
  const shown = whole ? boxes : boxes.flatMap((box) => cutAt(box, from));
  const [sinA, cosA] = [Math.sin(AZIMUTH), Math.cos(AZIMUTH)];
  const [sinO, cosO] = [Math.sin(OVER), Math.cos(OVER)];
  const seen = seenFrom(shown, ([along, deep, high]) => ({
    right: along * cosA + deep * sinA,
    up: -along * sinA * sinO + deep * cosA * sinO + high * cosO,
    farM: -along * sinA * cosO + deep * cosA * cosO - high * sinO,
  }));
  const extent = seenExtent(seen, []);
  const [wide, high] = [extent.right[1] - extent.right[0], extent.up[1] - extent.up[0]];
  const k = Math.min(room.w / wide, room.h / high);
  const spot = (at: Across): Spot => [
    room.x + (room.w - wide * k) / 2 + (at.right - extent.right[0]) * k,
    room.y + (room.h - high * k) / 2 + (extent.up[1] - at.up) * k,
  ];
  const start = whole ? right[0] : from;
  const openFrom = right[1] - (right[1] - start) * OPEN;
  const opens = ({ box }: SteelSeen) =>
    box.of === 'panel' && Math.max(...box.corners.map(([along]) => along)) > openFrom;
  const open = seen.filter(opens);
  return {
    whole,
    marks: [
      ...steelDrawn(fromFloorUp(seen.filter((one) => !opens(one))), spot),
      ...marksOf('panel', [
        linesDrawn(
          'panel',
          0.15,
          open.map(({ ring }) => [...ring, ...ring.slice(0, 1)].map(spot)),
        ),
      ]),
    ],
  };
}

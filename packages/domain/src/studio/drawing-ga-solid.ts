import type { TableKind } from './drawing-ga-seen';
import { panelsReach, seenExtent } from './drawing-ga-views';
import type { SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, type Room, type ShapeLook } from './drawing-pen';
import type { FromSide } from './drawing-side';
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
export const WHOLE_M = 8;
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

/** How a table in 3D lies in its room: the same for all of it and for some of its parts. */
export interface SolidView {
  /** All of the table is there, not its right end alone. */
  readonly whole: boolean;
  /** Its boxes, or what of them stands at that end. */
  readonly shown: readonly SteelBox[];
  /** From where along the table it is shown. */
  readonly from: number;
  readonly seen: (boxes: readonly SteelBox[]) => readonly SteelSeen[];
  readonly spot: (at: Across) => Spot;
  /** How high it stands on the paper. */
  readonly high: number;
  /** A place in the table, on the paper. */
  readonly put: (at: V3) => Spot;
  /** Whether a panel is only an outline, so the steel under it is seen. */
  readonly isOpen: (box: SteelBox) => boolean;
}

const [SIN_A, COS_A] = [Math.sin(AZIMUTH), Math.cos(AZIMUTH)];
const [SIN_O, COS_O] = [Math.sin(OVER), Math.cos(OVER)];

const sight = ([along, deep, high]: V3): FromSide => ({
  right: along * COS_A + deep * SIN_A,
  up: -along * SIN_A * SIN_O + deep * COS_A * SIN_O + high * COS_O,
  farM: -along * SIN_A * COS_O + deep * COS_A * COS_O - high * SIN_O,
});

/** A table in 3D as large as its room lets it; `beside`: other places that must be in the room too. */
export function solidView(
  boxes: readonly SteelBox[],
  room: Room,
  beside: (from: number) => readonly V3[] = () => [],
): SolidView {
  const { right } = panelsReach({ boxes });
  const whole = right[1] - right[0] <= WHOLE_M;
  const from = whole ? right[0] : right[1] - END_M;
  const shown = whole ? boxes : boxes.flatMap((box) => cutAt(box, from));
  const extent = seenExtent(seenFrom(shown, sight), beside(from).map(sight));
  const [wide, high] = [extent.right[1] - extent.right[0], extent.up[1] - extent.up[0]];
  const k = Math.min(room.w / wide, room.h / high);
  const spot = (at: Across): Spot => [
    room.x + (room.w - wide * k) / 2 + (at.right - extent.right[0]) * k,
    room.y + (room.h - high * k) / 2 + (extent.up[1] - at.up) * k,
  ];
  const openFrom = right[1] - (right[1] - from) * OPEN;
  return {
    ...{ whole, shown, from, spot, high: high * k },
    seen: (some) => seenFrom(some, sight),
    put: (at) => spot(sight(at)),
    isOpen: ({ of, corners }) =>
      of === 'panel' && Math.max(...corners.map(([along]) => along)) > openFrom,
  };
}

/** The panels that are only an outline. */
export const openDrawn = (
  { spot }: Pick<SolidView, 'spot'>,
  open: readonly SteelSeen[],
  { ink, wide }: Pick<ShapeLook, 'ink' | 'wide'>,
): readonly SheetMark[] =>
  marksOf('panel', [
    linesDrawn(
      ink,
      wide,
      open.map(({ ring }) => [...ring, ...ring.slice(0, 1)].map(spot)),
    ),
  ]);

/** The table in 3D as large as its room lets it, some of its panels open; whether all of it is there. */
export function solidDrawn(
  { boxes }: Pick<TableKind, 'boxes'>,
  room: Room,
): { readonly whole: boolean; readonly marks: readonly SheetMark[] } {
  const view = solidView(boxes, room);
  const seen = view.seen(view.shown);
  const isOpen = ({ box }: SteelSeen) => view.isOpen(box);
  return {
    whole: view.whole,
    marks: [
      ...steelDrawn(fromFloorUp(seen.filter((one) => !isOpen(one))), view.spot),
      ...openDrawn(view, seen.filter(isOpen), { ink: 'panel', wide: 0.15 }),
    ],
  };
}

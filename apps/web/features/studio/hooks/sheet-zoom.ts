/** How near a sheet is brought at most: its smallest letters are then easy to read on a phone. */
const NEAREST = 8;

/** One press of a zoom button, or a double tap on the whole sheet. */
const STEP = 1.6;
const TAP_STEP = 3;

/** A zoom out that ends this near to the whole sheet ends at it. */
const WHOLE_SHARE = 1.01;

/** How a sheet lies in its room. */
export interface SheetAt {
  /** 1: the whole sheet. */
  readonly scale: number;
  /** How far its middle is from the room's, in pixels. */
  readonly x: number;
  readonly y: number;
}

export interface SheetRoom {
  readonly room: { readonly wide: number; readonly high: number };
  /** The whole sheet, as large as it fits. */
  readonly sheet: { readonly wide: number; readonly high: number };
}

export const wholeSheet: SheetAt = { scale: 1, x: 0, y: 0 };

/** A sheet smaller than its room stands in the middle; a larger one never leaves a gap at an edge. */
export function heldInRoom({ scale, x, y }: SheetAt, { room, sheet }: SheetRoom): SheetAt {
  const over = (size: number, space: number) => Math.max(0, (size * scale - space) / 2);
  const within = (at: number, most: number) => Math.max(-most, Math.min(most, at));
  return {
    scale,
    x: within(x, over(sheet.wide, room.wide)),
    y: within(y, over(sheet.high, room.high)),
  };
}

/** `times` nearer, the point of the sheet at `x`, `y` from the room's middle staying there. */
export function zoomedAt(at: SheetAt, times: number, [x, y]: readonly [number, number]): SheetAt {
  const wanted = Math.max(1, Math.min(NEAREST, at.scale * times));
  const scale = times < 1 && wanted < WHOLE_SHARE ? 1 : wanted;
  const by = scale / at.scale;
  return { scale, x: x - (x - at.x) * by, y: y - (y - at.y) * by };
}

export const zoomStep = (way: 'in' | 'out'): number => (way === 'in' ? STEP : 1 / STEP);

/** A double tap brings the whole sheet near, and a near one back to the whole. */
export const tapStep = ({ scale }: SheetAt): number => (scale === 1 ? TAP_STEP : 1 / NEAREST);

export const isNearest = ({ scale }: SheetAt): boolean => scale === NEAREST;

import type { WiredBoard, WiredBox } from './wiring';
import { type BoxId, wiringIdNumber } from './wiring-ids';

/**
 * Which inverters share an AC board (`T-M05-006`): one board for every 6, in the order
 * of the list. No board is kept as such: only one a person moved is, named by the inverters it serves.
 */

/** One AC board takes this many boxes. */
export const BOXES_ON_BOARD = 6;

/** The boxes of each AC board, in the order of the list. */
export function boardsOf<Box>(boxes: readonly Box[]): readonly (readonly Box[])[] {
  return Array.from({ length: Math.ceil(boxes.length / BOXES_ON_BOARD) }, (_, i) =>
    boxes.slice(i * BOXES_ON_BOARD, (i + 1) * BOXES_ON_BOARD),
  );
}

/**
 * The AC board that now holds what the board whose first box was `first` held: a box that goes shifts the
 * groups of 6, so a board keeps the most of its boxes and may get another name. `null` with no box left.
 */
export function boardNow(boxes: readonly WiredBox[], first: BoxId): readonly WiredBox[] | null {
  const own = boxes.findIndex(({ id }) => id === first);
  // It is gone: what stood after it comes next, and boxes are numbered as they are added.
  const next = boxes.findIndex(({ id }) => wiringIdNumber(id) > wiringIdNumber(first));
  const from = own >= 0 ? own : next;
  const boards = boardsOf(boxes);
  const middle = from < 0 ? boxes.length - 1 : from + BOXES_ON_BOARD / 2;
  return boards[Math.min(boards.length - 1, Math.floor(middle / BOXES_ON_BOARD))] ?? null;
}

/**
 * What tells a board a person moved from every other one of the design: the first inverter it serves, so it
 * is the same board when one more joins it.
 */
export const boardName = ({ kind, boxes: [first], nth }: Omit<WiredBoard, 'place'>): string =>
  `${kind}|${first ?? ''}|${nth ?? ''}`;

/**
 * Whether a board that names no inverter has something to serve: the solar's own boards need a line of
 * small inverters, and the house's (its backup, its solar meter, its lock switch, a controller) stand by themselves.
 */
export const servesNoBox = ({ kind }: WiredBoard, hasLines: boolean): boolean =>
  kind !== 'dc' && (hasLines || (kind !== 'ac' && kind !== 'main'));

/** A board a person moved, as its boxes are now; `null` where all it served are gone. */
export function boardKept(
  board: WiredBoard,
  boxes: readonly WiredBox[],
  hasLines: boolean,
): WiredBoard | null {
  const [first] = board.boxes;
  if (first === undefined) return servesNoBox(board, hasLines) ? board : null;
  const stand = new Set<BoxId>(boxes.map(({ id }) => id));
  const left = board.boxes.filter((id) => stand.has(id));
  if (left.length === 0) return null;
  const now = board.kind === 'ac' ? (boardNow(boxes, first) ?? []).map(({ id }) => id) : left;
  const same = now.length === board.boxes.length && now.every((id, i) => id === board.boxes[i]);
  return same ? board : { ...board, boxes: now };
}

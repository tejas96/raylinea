import type { SupplyRules } from '../format/wiring-facts';
import type { InverterFacts, StudioWiring, WiredBoard, WiredBox } from './wiring';
import { isCentral } from './wiring-combiners';
import { type BoxId, wiringIdNumber } from './wiring-ids';
import { COMBINER_CASE, type PlacedThing, SMALL_CASE, type StandSize } from './wiring-stand-size';

/**
 * Which inverters share an AC board: one board for every 6, in the order of the list; and
 * which of those boards end at one main board, where a site is too big for one transformer. No board is
 * kept as such: only one a person moved is, named by the first inverter it serves.
 */

/** One AC board takes this many boxes. */
export const BOXES_ON_BOARD = 6;

/** The boxes of each AC board, in the order of the list. */
export function boardsOf<Box>(boxes: readonly Box[]): readonly (readonly Box[])[] {
  return Array.from({ length: Math.ceil(boxes.length / BOXES_ON_BOARD) }, (_, i) =>
    boxes.slice(i * BOXES_ON_BOARD, (i + 1) * BOXES_ON_BOARD),
  );
}

/** What a market says of how many inverters end at one place. */
export type BoardRules = Pick<SupplyRules, 'transformerMostKva' | 'lowVoltageMostKw'>;

const HAIR = 1e-9;

/** A site's inverters shared over so many groups by their kW, in the order of the list. */
function sharedBy<Box>(boxes: readonly Box[], kwOf: (box: Box) => number, groups: number) {
  const part = boxes.reduce((sum, box) => sum + kwOf(box), 0) / groups;
  const out: Box[][] = Array.from({ length: groups }, () => []);
  let before = 0;
  for (const box of boxes) {
    out[Math.min(groups - 1, Math.floor(before / part + HAIR))]?.push(box);
    before += kwOf(box);
  }
  return out.filter((group) => group.length > 0);
}

/**
 * The inverters that end at each main board: all at one, or, where they give more than one transformer
 * takes, as even as they go over as few as carry them.
 */
export function mainGroupsOf<Box>(
  boxes: readonly Box[],
  specOf: (box: Box) => InverterFacts | undefined,
  rules: Pick<SupplyRules, 'transformerMostKva'>,
): readonly (readonly Box[])[] {
  const kws = new Map(
    boxes.map((box) => {
      const spec = specOf(box);
      return [box, spec?.kind === 'inverter' ? (spec.acKw ?? 0) : 0];
    }),
  );
  return groupsByKw(boxes, (box) => kws.get(box) ?? 0, rules);
}

/** Things that give power, shared over as few main boards as one transformer each can take. */
export function groupsByKw<Box>(
  boxes: readonly Box[],
  kwOf: (box: Box) => number,
  { transformerMostKva }: Pick<SupplyRules, 'transformerMostKva'>,
): readonly (readonly Box[])[] {
  const sumOf = (group: readonly Box[]) => group.reduce((sum, box) => sum + kwOf(box), 0);
  let groups = Math.max(1, Math.ceil(sumOf(boxes) / transformerMostKva - HAIR));
  // One too big for a transformer of that size stands alone: more groups would not help it.
  while (groups < boxes.length) {
    const shared = sharedBy(boxes, kwOf, groups);
    const over = shared.some(
      (group) => group.length > 1 && sumOf(group) > transformerMostKva + HAIR,
    );
    if (!over) return shared;
    groups++;
  }
  return groups <= 1 ? [boxes] : boxes.map((box) => [box]);
}

/** The inverters of each AC board and of each main board of a site. */
export interface BoardGroups {
  readonly ac: readonly (readonly WiredBox[])[];
  readonly main: readonly (readonly WiredBox[])[];
}

/** The boards of a site: an AC one never serves two main ones. */
export function boxBoardsOf(
  wiring: Pick<StudioWiring, 'boxes' | 'models'>,
  supply: BoardRules,
): BoardGroups {
  const main = mainsOfWiring(wiring, supply);
  return { ac: main.flatMap(boardsOf), main };
}

/**
 * The inverters of a wiring that end at each main board. On a site past the low voltage line a central one
 * stands at its own transformer: no board takes it, and no cable of ours leaves it.
 */
export function mainsOfWiring(
  { boxes, models }: Pick<StudioWiring, 'boxes' | 'models'>,
  supply: BoardRules,
): readonly (readonly WiredBox[])[] {
  const specs = new Map(models.map(({ id, spec }) => [id, spec]));
  const specOf = ({ model }: WiredBox) => specs.get(model);
  const kw = boxes.reduce((sum, box) => {
    const spec = specOf(box);
    return sum + (spec?.kind === 'inverter' ? (spec.acKw ?? 0) : 0);
  }, 0);
  const high = kw > (supply.lowVoltageMostKw ?? Number.POSITIVE_INFINITY);
  const cabled = high ? boxes.filter((box) => !isCentral(specOf(box))) : boxes;
  return mainGroupsOf(cabled, specOf, supply);
}

/**
 * The AC board that now holds what the board whose first box was `first` held: a box that goes shifts the
 * groups of 6, so a board keeps the most of its boxes and may get another name. `null` with no box left.
 */
export function boardNow(
  boards: readonly (readonly WiredBox[])[],
  first: BoxId,
): readonly WiredBox[] | null {
  const boxes = boards.flat();
  const own = boxes.findIndex(({ id }) => id === first);
  // It is gone: what stood after it comes next, and boxes are numbered as they are added.
  const next = boxes.findIndex(({ id }) => wiringIdNumber(id) > wiringIdNumber(first));
  const from = own >= 0 ? own : next;
  const last = boxes.length - 1;
  const middle = boxes[from < 0 ? last : Math.min(last, from + BOXES_ON_BOARD / 2)];
  return boards.find((board) => middle !== undefined && board.includes(middle)) ?? null;
}

/**
 * What tells a board a person moved from every other one of the design: the first inverter it serves, so it
 * is the same board when one more joins it.
 */
export const boardName = ({ kind, boxes: [first], nth }: Omit<WiredBoard, 'place'>): string =>
  `${kind}|${first ?? ''}|${nth ?? ''}`;

/** The DCDB of an inverter: of the kind `dc` as a combiner is, with no number, for an inverter has one. */
export const isDcdb = ({ kind, nth }: Omit<WiredBoard, 'place'>): boolean =>
  kind === 'dc' && nth === undefined;
export const dcdbOf = (box: BoxId): Omit<WiredBoard, 'place'> => ({ kind: 'dc', boxes: [box] });
/** What a board is called by: its kind, and a DCDB's own. */
export const boardCalled = (board: Omit<WiredBoard, 'place'>): string =>
  isDcdb(board) ? 'dcdb' : board.kind;
export const isCombiner = (board: Omit<WiredBoard, 'place'>): boolean =>
  board.kind === 'dc' && !isDcdb(board);

/** What a board measures: a combiner is larger than all others. */
export const sizeOfBoard = (board: Omit<WiredBoard, 'place'>): StandSize =>
  isCombiner(board) ? COMBINER_CASE : SMALL_CASE;
/** The boards that a person placed: the studio stands nothing on them. */
export const boardsPlaced = (boards: StudioWiring['boards']): readonly PlacedThing[] =>
  (boards ?? []).map((board) => ({ place: board.place, size: sizeOfBoard(board) }));

/**
 * Whether a board that names no inverter has something to serve: the solar's own boards need a line of
 * small inverters, and the house's (its backup, its solar meter, its lock switch, a controller) stand by themselves.
 */
export const servesNoBox = ({ kind }: WiredBoard, hasLines: boolean): boolean =>
  kind !== 'dc' && (hasLines || (kind !== 'ac' && kind !== 'main'));

/** A board a person moved, as its boxes are now; `null` where all it served are gone. */
export function boardKept(
  board: WiredBoard,
  groups: BoardGroups,
  hasLines: boolean,
): WiredBoard | null {
  const [first] = board.boxes;
  if (first === undefined) return servesNoBox(board, hasLines) ? board : null;
  const stand = new Set<BoxId>(groups.ac.flat().map(({ id }) => id));
  const left = board.boxes.filter((id) => stand.has(id));
  if (left.length === 0) return null;
  const { kind } = board;
  const mine = kind === 'ac' ? groups.ac : kind === 'main' ? groups.main : null;
  const own = mine === null ? null : boardNow(mine, first);
  const now = own === null ? left : own.map(({ id }) => id);
  const same = now.length === board.boxes.length && now.every((id, i) => id === board.boxes[i]);
  return same ? board : { ...board, boxes: now };
}

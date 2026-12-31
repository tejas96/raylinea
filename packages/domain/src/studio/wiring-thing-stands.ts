import type { WiringCables } from './cables';
import type { StudioWiring, WiredBoard, WirePlace } from './wiring';
import { batteryAt, batterySizeOf } from './wiring-battery';
import { boardName, dcdbOf, isDcdb, sizeOfBoard } from './wiring-boards';
import { placeGiven, type WiredThing } from './wiring-hand-things';
import { type PlacedThing, SMALL_CASE, type StandSize, sizeOfModel } from './wiring-stand-size';

/** Each thing of a wiring as it stands now: what it measures, and where. */

type Stands = Pick<WiringCables, 'stands' | 'combinerStands' | 'dcdbs'>;

/** What a thing of a wiring measures. */
export function sizeOfThing(wiring: StudioWiring, thing: WiredThing): StandSize {
  if (thing.of === 'battery') {
    const battery = batteryAt(wiring, thing.joins);
    return battery === null ? SMALL_CASE : batterySizeOf(battery);
  }
  if (thing.of === 'board') return sizeOfBoard(thing.board);
  if (thing.of !== 'box') return SMALL_CASE;
  const model = wiring.boxes.find(({ id }) => id === thing.box)?.model;
  return model === undefined ? SMALL_CASE : sizeOfModel(wiring.models, model);
}

/** Where a DCDB or a combiner stands. */
function onPanelsSide(
  { combinerStands, dcdbs }: Pick<WiringCables, 'combinerStands' | 'dcdbs'>,
  board: Omit<WiredBoard, 'place'>,
): WirePlace | null {
  const { boxes, nth } = board;
  const mine = isDcdb(board)
    ? dcdbs.find(({ box }) => box === boxes[0])
    : combinerStands.find((each) => each.box === boxes[0] && each.nth === nth);
  return mine?.place ?? null;
}

/** Where a thing stands: a board nobody moved has the studio's own place, which is known with the cables. */
export function placeOfThing(
  wiring: StudioWiring,
  cables: Stands | null,
  thing: WiredThing,
): WirePlace | null {
  if (thing.of === 'box' || thing.of === 'battery') return placeGiven(wiring, thing);
  if (thing.of === 'meter') return wiring.meter ?? cables?.stands.meter ?? null;
  if (thing.of === 'joins') return wiring.joins ?? cables?.stands.meter ?? null;
  if (cables === null) return null;
  const { kind } = thing.board;
  const { boards, mains, company } = cables.stands;
  if (kind === 'dc') return onPanelsSide(cables, thing.board);
  if (kind !== 'ac' && kind !== 'main') {
    return company.find((each) => each.kind === kind)?.place ?? null;
  }
  const name = boardName(thing.board);
  const all = kind === 'ac' ? boards : mains;
  return all.find(({ board }) => boardName(board) === name)?.place ?? null;
}

/** Every board as the cables tell where it stands. */
function boardsStanding({ stands, combinerStands, dcdbs }: Stands): readonly WiredThing[] {
  return [
    ...[...stands.boards, ...stands.mains].map(({ board }) => board),
    ...stands.company.map(({ kind }) => ({ kind, boxes: [] })),
    ...combinerStands.map(({ box, nth }) => ({ kind: 'dc', boxes: [box], nth }) as const),
    ...dcdbs.map(({ box }) => dcdbOf(box)),
  ].map((board) => ({ of: 'board', board }));
}

/**
 * What else stands: a thing in hand may not go where one of them is. A board that nobody placed gives way to an
 * inverter, a battery and the meter, but not to another board.
 */
export function othersPlaced(
  wiring: StudioWiring,
  cables: Stands | null,
  but: WiredThing,
): readonly PlacedThing[] {
  const things: readonly WiredThing[] = [
    ...wiring.boxes.map(({ id }) => ({ of: 'box', box: id }) as const),
    ...(wiring.batteries ?? []).map(({ joins }) => {
      return { of: 'battery', joins: joins === 'ac' ? joins : joins.box } as const;
    }),
    { of: 'meter' },
    { of: 'joins' },
    ...(cables === null
      ? (wiring.boards ?? []).map((board) => ({ of: 'board', board }) as const)
      : boardsStanding(cables)),
  ];
  return things.flatMap((thing) => {
    if (sameThing(thing, but)) return [];
    const studios = but.of === 'board' ? placeOfThing(wiring, cables, thing) : null;
    const place = studios ?? placeGiven(wiring, thing);
    return place === null ? [] : [{ place, size: sizeOfThing(wiring, thing) }];
  });
}

/** Whether two names are of one thing. */
export function sameThing(a: WiredThing, b: WiredThing): boolean {
  if (a.of === 'box' && b.of === 'box') return a.box === b.box;
  if (a.of === 'battery' && b.of === 'battery') return a.joins === b.joins;
  if (a.of === 'board' && b.of === 'board') return boardName(a.board) === boardName(b.board);
  return a.of === b.of;
}

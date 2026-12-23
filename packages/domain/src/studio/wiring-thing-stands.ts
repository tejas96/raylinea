import type { WiringCables } from './cables';
import type { StudioWiring, WirePlace } from './wiring';
import { batteryAt, batterySizeOf } from './wiring-battery';
import { boardName } from './wiring-boards';
import { placeGiven, type WiredThing } from './wiring-hand-things';
import {
  COMBINER_CASE,
  type PlacedThing,
  SMALL_CASE,
  type StandSize,
  standSizeOf,
} from './wiring-stand-size';

/** Each thing of a wiring as it stands now (`T-M05-006`): what it measures, and where. */

/** What a thing of a wiring measures. */
export function sizeOfThing(wiring: StudioWiring, thing: WiredThing): StandSize {
  if (thing.of === 'battery') {
    const battery = batteryAt(wiring, thing.joins);
    return battery === null ? SMALL_CASE : batterySizeOf(battery);
  }
  if (thing.of === 'board' && thing.board.kind === 'dc') return COMBINER_CASE;
  if (thing.of !== 'box') return SMALL_CASE;
  const model = wiring.boxes.find(({ id }) => id === thing.box)?.model;
  const spec = wiring.models.find(({ id }) => id === model)?.spec;
  return spec === undefined ? SMALL_CASE : standSizeOf(spec);
}

/** Where a thing stands: a board nobody moved has the studio's own place, which is known with the cables. */
export function placeOfThing(
  wiring: StudioWiring,
  cables: Pick<WiringCables, 'stands' | 'combinerStands'> | null,
  thing: WiredThing,
): WirePlace | null {
  if (thing.of === 'box' || thing.of === 'battery') return placeGiven(wiring, thing);
  if (thing.of === 'meter') return wiring.meter ?? cables?.stands.meter ?? null;
  if (thing.of === 'joins') return wiring.joins ?? cables?.stands.meter ?? null;
  if (cables === null) return null;
  const { kind, boxes, nth } = thing.board;
  const { boards, mains, company } = cables.stands;
  if (kind === 'dc') {
    const mine = cables.combinerStands.find((each) => each.box === boxes[0] && each.nth === nth);
    return mine?.place ?? null;
  }
  if (kind !== 'ac' && kind !== 'main') {
    return company.find((each) => each.kind === kind)?.place ?? null;
  }
  const name = boardName(thing.board);
  const all = kind === 'ac' ? boards : mains;
  return all.find(({ board }) => boardName(board) === name)?.place ?? null;
}

/** All that a person placed, but one: a thing in hand may not go where one of them is. */
export function othersPlaced(wiring: StudioWiring, but: WiredThing): readonly PlacedThing[] {
  const things: readonly WiredThing[] = [
    ...wiring.boxes.map(({ id }) => ({ of: 'box', box: id }) as const),
    ...(wiring.batteries ?? []).map(({ joins }) => {
      return { of: 'battery', joins: joins === 'ac' ? joins : joins.box } as const;
    }),
    { of: 'meter' },
    { of: 'joins' },
  ];
  return things.flatMap((thing) => {
    if (sameThing(thing, but)) return [];
    const place = placeGiven(wiring, thing);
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

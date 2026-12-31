import {
  type BoxId,
  batteryAt,
  batteryHoldsKwh,
  dcdbOf,
  faultTone,
  type InHand,
  type StoodThing,
  type StudioWiring,
  sameThing,
  sizeOfThing,
  standSizeOf,
  type WiredBoard,
  type WiredThing,
  type WirePlace,
} from '@raylinea/domain';
import { type CableSurfaces, wiredPoseOf } from '@raylinea/domain/studio-kernel';
import type { WiringWorks } from './use-wiring-works';
import type { BoxDrawn, ThingDrawn, WiringDrawn } from './wiring-drawn';

/** The inverters and what stands on the grid's side of them, as the scene draws them. */

/** Every inverter where it stands, in the tone of what is wrong with it. */
export function boxesDrawn(
  { read, faults }: WiringWorks,
  surfaces: CableSurfaces,
  hand: InHand | null,
  open: string | null,
  goes: string | null,
): readonly BoxDrawn[] {
  return read.boxes.flatMap((load): readonly BoxDrawn[] => {
    const size = standSizeOf(load.model.spec);
    const pose = wiredPoseOf(surfaces, load.box.place, size);
    if (pose === null) return [];
    const mine = faults.filter((fault) => 'box' in fault && fault.box === load.nth);
    const tone = mine.some((fault) => faultTone(fault) === 'red')
      ? 'red'
      : mine.length > 0
        ? 'amber'
        : null;
    const { id } = load.box;
    const picked = hand?.of === 'all' || (hand?.of === 'box' ? hand.box === id : open === id);
    const own = { id, nth: load.nth, kw: load.spec?.acKw ?? null, pose, size };
    return [{ ...own, tone: goes === id ? 'amber' : tone, picked, goes: goes === id }];
  });
}

/** An inverter or a battery marked in another step: over its case, so what stops there or stands on it is seen. */
export function thingHere(
  { boxes, things }: Pick<WiringDrawn, 'boxes' | 'things'>,
  at: StoodThing,
): WiringDrawn['no'] {
  const stands =
    at.of === 'box'
      ? boxes.find(({ id }) => id === at.box)
      : things.find(({ thing }) => thing.of === 'battery' && thing.joins === at.joins);
  if (stands === undefined) return null;
  const { middle } = stands.pose;
  const why = at.of === 'box' ? 'box_here' : 'battery_here';
  return { why, at: { ...middle, up: middle.up + stands.size.highM } };
}

/** A battery the design does not have, and the switch that comes with its first one. */
function isFresh(stood: StudioWiring | null, wiring: StudioWiring, thing: WiredThing): boolean {
  if (stood === null || stood === wiring) return false;
  if (thing.of === 'board') return thing.board.kind === 'backup' && !stood.batteries?.length;
  if (thing.of !== 'battery') return false;
  const [now, was] = [batteryAt(wiring, thing.joins), batteryAt(stood, thing.joins)];
  return was === null || was.model !== now?.model || was.count !== now.count;
}

/** The tone of what is wrong with a battery. */
function toneOf(faults: WiringWorks['faults'], joins: BoxId | 'ac'): ThingDrawn['tone'] {
  const mine = faults.find((fault) => fault.kind === 'battery' && fault.joins === joins);
  return mine === undefined ? null : faultTone(mine);
}

/** The batteries, the boards, the main panel and the meter, where they stand. */
export function thingsDrawn(
  { wiring, cables, faults }: WiringWorks,
  surfaces: CableSurfaces,
  hand: InHand | null,
  /** The wiring of the design itself: a battery looked at stands in `wiring` alone. */
  stood: StudioWiring | null,
): readonly ThingDrawn[] {
  const one = (
    what: ThingDrawn['what'],
    key: string,
    thing: WiredThing,
    place: WirePlace | null | undefined,
    holds: ThingDrawn['holds'] = null,
  ): readonly ThingDrawn[] => {
    const size = sizeOfThing(wiring, thing);
    const pose = place == null ? null : wiredPoseOf(surfaces, place, size);
    if (pose === null) return [];
    const guess = what === 'meter' && wiring.meter?.setBy !== 'person';
    const picked = hand !== null && hand.of !== 'all' && sameThing(hand, thing);
    const fresh = isFresh(stood, wiring, thing);
    const tone = thing.of === 'battery' ? toneOf(faults, thing.joins) : null;
    return [{ key, what, thing, pose, size, guess, holds, picked, fresh, tone }];
  };
  const batteries = (wiring.batteries ?? []).flatMap(({ joins, spec, count, place }) => {
    const on = joins === 'ac' ? joins : joins.box;
    const holds = { kwh: batteryHoldsKwh({ spec, count }) };
    return one('battery', `battery:${on}`, { of: 'battery', joins: on }, place, holds);
  });
  // Where a board hangs is known with the cables; a battery stands where the design has it.
  if (cables === null) return batteries;
  const { boards, mains, company } = cables.stands;
  const board = (own: Omit<WiredBoard, 'place'>): WiredThing => ({ of: 'board', board: own });
  // The boards of the list (`wiring-boards-view.ts`), by the same number: the main ones where there are more.
  const serving = (all: readonly { readonly board: Omit<WiredBoard, 'place'> }[]) =>
    all.filter(({ board: { boxes } }) => boxes.length > 0).length;
  const listed = serving(mains) > 1 ? 'main' : serving(boards) > 1 ? 'ac' : null;
  const of = (
    each: { readonly board: Omit<WiredBoard, 'place'> },
    i: number,
  ): ThingDrawn['holds'] =>
    each.board.boxes.length === 0 ? null : { nth: i + 1, boxes: each.board.boxes.length };
  const beforeOf = (box: BoxId): ThingDrawn['holds'] =>
    cables.dcdbs.length < 2 ? null : { before: wiring.boxes.findIndex(({ id }) => id === box) + 1 };
  return [
    ...batteries,
    ...cables.combinerStands.flatMap(({ box, nth, place }) =>
      one('dc', `dc:${box}:${nth}`, board({ kind: 'dc', boxes: [box], nth }), place),
    ),
    ...cables.dcdbs.flatMap(({ box, place }) =>
      one('dcdb', `dcdb:${box}`, board(dcdbOf(box)), place, beforeOf(box)),
    ),
    ...boards.flatMap((each, i) =>
      one('ac', `ac:${i}`, board(each.board), each.place, listed === 'ac' ? of(each, i) : null),
    ),
    ...mains.flatMap((each, i) =>
      one(
        'main',
        `main:${i}`,
        board(each.board),
        each.place,
        listed === 'main' ? of(each, i) : null,
      ),
    ),
    ...company.flatMap(({ kind, place }) => one(kind, kind, board({ kind, boxes: [] }), place)),
    ...one('joins', 'joins', { of: 'joins' }, wiring.joins),
    ...one('meter', 'meter', { of: 'meter' }, wiring.meter),
  ];
}

/** Whether the wall or the roof of a thing is gone. */
function goneOf({ faults, places, batteries }: WiringWorks, thing: InHand): boolean {
  if (thing.of === 'box') return places.get(thing.box)?.gone === true;
  if (thing.of === 'battery') return batteries.get(thing.joins)?.gone === true;
  return (
    thing.of === 'meter' &&
    faults.some((fault) => fault.kind === 'meter_gone' && fault.of === 'meter')
  );
}

/** The studio's own places for an inverter, a battery or a meter whose wall is gone: they show in blue. */
export function homesDrawn(
  works: WiringWorks | null,
  surfaces: CableSurfaces | null,
  thing: InHand | null,
  homes: readonly WirePlace[] | null,
): WiringDrawn['homes'] {
  if (works === null || surfaces === null || homes === null) return [];
  if (thing === null || thing.of === 'all' || !goneOf(works, thing)) return [];
  const size = sizeOfThing(works.wiring, thing);
  return homes.flatMap((home) => {
    const pose = wiredPoseOf(surfaces, home, size);
    return pose === null ? [] : [{ pose, size }];
  });
}

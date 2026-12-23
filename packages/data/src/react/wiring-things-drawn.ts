import {
  boardName,
  boardsOf,
  faultTone,
  type InHand,
  SMALL_CASE,
  standSizeOf,
  type WirePlace,
} from '@raylinea/domain';
import { type CableSurfaces, wiredPoseOf } from '@raylinea/domain/studio-kernel';
import type { WiringWorks } from './use-wiring-works';
import type { BoxDrawn, ThingDrawn, WiringDrawn } from './wiring-drawn';

/** The inverters and what stands on the grid's side of them, as the scene draws them (`T-M05-006`). */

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

/** An inverter marked in another step: over its case, so what stops there or stands on it is seen. */
export const boxHere = (box: BoxDrawn | undefined): WiringDrawn['no'] =>
  box === undefined
    ? null
    : { why: 'box_here', at: { ...box.pose.middle, up: box.pose.middle.up + box.size.highM } };

/** Whether a thing of the grid's side is the one in hand. */
const isHeld = (hand: InHand | null, thing: InHand): boolean =>
  hand?.of === 'board' && thing.of === 'board'
    ? boardName(hand.board) === boardName(thing.board)
    : hand?.of === thing.of;

/** The boards, the main panel and the meter, where they stand. */
export function thingsDrawn(
  { wiring, cables }: WiringWorks,
  surfaces: CableSurfaces,
  hand: InHand | null,
): readonly ThingDrawn[] {
  if (cables === null) return [];
  const { boards, main, company } = cables.stands;
  const one = (
    what: ThingDrawn['what'],
    key: string,
    thing: InHand,
    place: WirePlace | null | undefined,
  ): readonly ThingDrawn[] => {
    const pose = place == null ? null : wiredPoseOf(surfaces, place, SMALL_CASE);
    if (pose === null) return [];
    const guess = what === 'meter' && wiring.meter?.setBy !== 'person';
    return [{ key, what, thing, pose, size: SMALL_CASE, guess, picked: isHeld(hand, thing) }];
  };
  const groups = boardsOf(wiring.boxes).map((boxes) => boxes.map(({ id }) => id));
  const all = wiring.boxes.map(({ id }) => id);
  return [
    ...groups.flatMap((boxes, i) =>
      one('ac', `ac:${i}`, { of: 'board', board: { kind: 'ac', boxes } }, boards[i]),
    ),
    ...one('main', 'main', { of: 'board', board: { kind: 'main', boxes: all } }, main),
    ...company.flatMap(({ kind, place }) =>
      one(kind, kind, { of: 'board', board: { kind, boxes: [] } }, place),
    ),
    ...one('joins', 'joins', { of: 'joins' }, wiring.joins),
    ...one('meter', 'meter', { of: 'meter' }, wiring.meter),
  ];
}

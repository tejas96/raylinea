import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { between } from './roof-shape';
import type { StudioWiring, WirePlace } from './wiring';
import { batteryAt, batterySizeOf } from './wiring-battery';
import { batteryHomeOf } from './wiring-battery-home';
import { boardsPlaced } from './wiring-boards';
import type { WiringGround } from './wiring-ground';
import { dcdbBoxesOf } from './wiring-guards';
import type { BoxId } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { panelsOfRuns } from './wiring-runs';
import { wiringSiteOf } from './wiring-site';
import {
  type PlacedThing,
  type RowSize,
  rowSizeOf,
  SMALL_CASE,
  type StandSize,
  standSizeOf,
} from './wiring-stand-size';
import { METER_ROOM_M, type StandsAsk, type Stood, standsOf, takenBy } from './wiring-stands';
import { wallOfPlace, wallSpotAt } from './wiring-wall-spots';

/** What the studio would place anew: one inverter, all of them in their order, the meter, or a battery. */
export type HomeOf = { readonly box: BoxId } | { readonly battery: BoxId | 'ac' } | 'all' | 'meter';

export interface HomesAsk {
  readonly wiring: StudioWiring;
  readonly rules: WiringRules;
  readonly of: HomeOf;
}

/** The row starts to the right of a meter the studio hung with it; beside a person's own it may not. */
const besideMeter = (meter: WirePlace | undefined): StandsAsk['from'] =>
  meter?.setBy === 'system' ? { place: meter, leftM: -METER_ROOM_M / 2 } : undefined;

/** An inverter that stands, with its size. */
interface InPlace {
  readonly id: BoxId;
  readonly place: WirePlace;
  readonly size: RowSize;
}

const wideOf = ({ size }: Pick<PlacedThing, 'size'>): number => size.wideM + size.sideM;
/** What it takes along its wall. */
const wide = (thing: PlacedThing): Stood => ({ place: thing.place, wideM: wideOf(thing) });

/** The place of each inverter in the row the studio would hang all of them in, held by the one that stays. */
function rowOfAll(
  ask: StandsAsk,
  boxes: readonly InPlace[],
  nth: number,
  meter: WirePlace | undefined,
  panelsOf: readonly (readonly GroundPoint[])[],
): readonly WirePlace[] {
  const [first, second] = boxes;
  if (first === undefined) return [];
  let from: StandsAsk['from'];
  if (nth > 0) from = { place: first.place, leftM: wideOf(first) / 2 };
  else if (second !== undefined) {
    from = {
      place: second.place,
      leftM: wideOf(second) / 2 + wideOf(first) + first.size.rightM,
    };
  } else from = besideMeter(meter);
  const others = new Set(boxes.map(({ place }) => place));
  const row = standsOf(
    { ...ask, from, stood: ask.stood.filter(({ place }) => !others.has(place)) },
    boxes.map(({ size }) => size),
    panelsOf,
  );
  return row?.boxes ?? [];
}

const STANDS_M = 0.05;

/** One inverter's own place in the row they all hang in; `null` where that is not free. */
function inItsRow(
  ask: StandsAsk,
  boxes: readonly InPlace[],
  one: BoxId,
  meter: WirePlace | undefined,
  boards: readonly PlacedThing[],
  panelsOf: readonly (readonly GroundPoint[])[],
): WirePlace | null {
  const nth = boxes.findIndex(({ id }) => id === one);
  const box = boxes[nth];
  if (box === undefined) return null;
  const row = rowOfAll(ask, boxes, nth, meter, panelsOf);
  // A row of before the DCDBs had a place has no room for them: it stays as the others stand in it.
  const close = boxes.map((each) => ({ ...each, size: rowSizeOf(each.size, false) }));
  const closeRow = rowOfAll(ask, close, nth, meter, panelsOf);
  const isRow = (places: readonly WirePlace[]) =>
    boxes.every(({ place }, i) => {
      const at = places[i]?.at;
      return i === nth || (at !== undefined && between(at, place.at) < STANDS_M);
    });
  const place = (!isRow(row) && isRow(closeRow) ? closeRow : row)[nth];
  const hangs = place?.on === 'wall' ? wallOfPlace(ask.surfaces, place) : null;
  if (place === undefined || hangs === null) return null;
  const onBoard = boards.some(({ place: { at }, size: { wideM } }) => {
    return between(at, place.at) < (wideM + box.size.wideM) / 2;
  });
  if (onBoard) return null;
  return wallSpotAt(ask, hangs, wideOf(box), takenBy(ask)) === null ? null : place;
}

/** The inverters of a wiring as they stand, each with the room of the DCDB it has. */
function boxesPlaced(
  document: StudioDocument,
  { wiring, rules }: Pick<HomesAsk, 'wiring' | 'rules'>,
): readonly InPlace[] {
  const { boxes, models } = wiring;
  const boxed = dcdbBoxesOf(document, wiring, rules);
  return boxes.flatMap(({ id, model, place }) => {
    const spec = models.find((each) => each.id === model)?.spec;
    return spec === undefined
      ? []
      : [{ id, place, size: rowSizeOf(standSizeOf(spec), boxed.has(id)) }];
  });
}

/** A battery beside the inverter it is on; one on the AC side beside the meter, where solar joins. */
function batteryHome(
  ground: WiringGround,
  document: StudioDocument,
  asked: Pick<HomesAsk, 'wiring' | 'rules'>,
  joins: BoxId | 'ac',
): readonly WirePlace[] {
  const { wiring } = asked;
  const battery = batteryAt(wiring, joins);
  const boxes = boxesPlaced(document, asked);
  const meter = wiring.joins ?? wiring.meter;
  const atMeter = meter === undefined ? undefined : { place: meter, size: SMALL_CASE };
  const serves = boxes.find(({ id }) => id === joins) ?? boxes[0] ?? atMeter;
  if (battery === null || serves === undefined) return [];
  const { surfaces, sunOn } = ground;
  const others = [
    ...(wiring.batteries ?? [])
      .filter((each) => each !== battery)
      .map((each) => ({ place: each.place, size: batterySizeOf(each) })),
    ...boardsPlaced(wiring.boards),
  ];
  const ask: StandsAsk = {
    ...{ document, surfaces, sunOn, meter: serves.place.at },
    stood: [
      ...(meter === undefined ? [] : [{ place: meter, wideM: METER_ROOM_M }]),
      ...[...boxes, ...others].map(wide),
    ],
  };
  // The breaker box hangs beside the meter, on the side of the inverters: that room is kept.
  const near = meter === undefined ? [] : [{ place: meter, size: METER_ROOM }];
  const home = batteryHomeOf(ground, ask, serves, batterySizeOf(battery), [
    ...boxes,
    ...others,
    ...near,
  ]);
  return home === null ? [] : [home];
}
/** The meter with the board beside it, down to the floor: a battery before them would be in the way. */
const METER_ROOM: StandSize = { ...SMALL_CASE, wideM: METER_ROOM_M, highM: 3 };

/** The meter stands to the left of the first inverter, as a new row has it. */
const leftOfFirst = ([first]: readonly InPlace[]): StandsAsk['from'] =>
  first === undefined ? undefined : { place: first.place, leftM: METER_ROOM_M + wideOf(first) / 2 };

/** The meter's own place, beside the inverters. */
function meterHome(ask: StandsAsk, boxes: readonly InPlace[]): readonly WirePlace[] {
  const near = boxes.map(({ place }) => [place.at]);
  const at = { ...ask, meter: null, stood: boxes.map(wide), from: leftOfFirst(boxes) };
  const place = standsOf(at, [], near)?.meter ?? null;
  return place === null ? [] : [place];
}

/**
 * Where the studio itself would stand some things of a wiring, with all others where they are: *Put it
 * back*, *Move all*, and the new place it shows when a wall is gone (`E32`). In the order of the list;
 * none where nothing is free.
 */
export function homesOf(
  ground: WiringGround,
  document: StudioDocument,
  asked: HomesAsk,
): readonly WirePlace[] {
  const { wiring, of } = asked;
  if (typeof of === 'object' && 'battery' in of) {
    return batteryHome(ground, document, asked, of.battery);
  }
  const { surfaces, sunOn } = ground;
  const site = wiringSiteOf(document);
  const boxes = boxesPlaced(document, asked);
  const meter = wiring.joins ?? wiring.meter;
  const stay = of === 'all' ? [] : boxes.filter(({ id }) => of === 'meter' || of.box !== id);
  const atMeter = meter === undefined ? [] : [{ place: meter, wideM: METER_ROOM_M }];
  const ask: StandsAsk = {
    ...{ document, surfaces, sunOn, meter: meter?.at ?? null },
    stood: [...atMeter, ...stay.map(wide)],
  };
  if (of === 'meter') return meterHome(ask, boxes);
  const panelsNear = ({ id }: InPlace) =>
    wiring.strings
      .filter(({ to }) => 'box' in to && to.box === id)
      .flatMap(({ runs }) => panelsOfRuns(runs).filter(site.stands).map(site.spot));
  const from = besideMeter(meter);
  const rowOf = (row: readonly InPlace[], stood: readonly Stood[]) =>
    standsOf(
      { ...ask, from, stood },
      row.map(({ size }) => size),
      row.map(panelsNear),
    )?.boxes ?? [];
  if (of === 'all') return rowOf(boxes, ask.stood);
  // A board that a person placed stays where one inverter is put back; before the row of all it gives way.
  const boards = boardsPlaced(wiring.boards);
  const own = inItsRow(ask, boxes, of.box, meter, boards, boxes.map(panelsNear));
  if (own !== null) return [own];
  return rowOf(
    boxes.filter(({ id }) => id === of.box),
    [...ask.stood, ...boards.map(({ place, size: { wideM } }) => ({ place, wideM }))],
  );
}

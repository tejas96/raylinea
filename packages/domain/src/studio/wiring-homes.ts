import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { StudioWiring, WirePlace } from './wiring';
import type { WiringGround } from './wiring-ground';
import type { BoxId } from './wiring-ids';
import { panelsOfRuns } from './wiring-runs';
import { wiringSiteOf } from './wiring-site';
import { type StandSize, standSizeOf } from './wiring-stand-size';
import { METER_ROOM_M, type StandsAsk, type Stood, standsOf, takenBy } from './wiring-stands';
import { wallOfPlace, wallSpotAt } from './wiring-wall-spots';

/** What the studio would place anew: one inverter, all of them in their order, or the meter. */
export type HomeOf = { readonly box: BoxId } | 'all' | 'meter';

/** The row starts to the right of a meter the studio hung with it; beside a person's own it may not. */
const besideMeter = (meter: WirePlace | undefined): StandsAsk['from'] =>
  meter?.setBy === 'system' ? { place: meter, leftM: -METER_ROOM_M / 2 } : undefined;

/** An inverter that stands, with its size. */
interface InPlace {
  readonly id: BoxId;
  readonly place: WirePlace;
  readonly size: StandSize;
}

const wideOf = ({ size }: InPlace): number => size.wideM + size.sideM;

/** One inverter's own place in the row the studio would hang all of them in; `null` where that is not free. */
function inItsRow(
  ask: StandsAsk,
  boxes: readonly InPlace[],
  one: BoxId,
  meter: WirePlace | undefined,
  panelsOf: readonly (readonly GroundPoint[])[],
): WirePlace | null {
  const nth = boxes.findIndex(({ id }) => id === one);
  const [first, second] = boxes;
  const box = boxes[nth];
  if (box === undefined || first === undefined) return null;
  let from: StandsAsk['from'];
  if (nth > 0) from = { place: first.place, leftM: wideOf(first) / 2 };
  else if (second !== undefined) {
    from = { place: second.place, leftM: wideOf(second) / 2 + wideOf(first) };
  } else from = besideMeter(meter);
  const others = new Set(boxes.map(({ place }) => place));
  const row = standsOf(
    { ...ask, from, stood: ask.stood.filter(({ place }) => !others.has(place)) },
    boxes.map(({ size }) => size),
    panelsOf,
  );
  const place = row?.boxes[nth];
  const hangs = place?.on === 'wall' ? wallOfPlace(ask.surfaces, place) : null;
  if (place === undefined || hangs === null) return null;
  return wallSpotAt(ask, hangs, wideOf(box), takenBy(ask)) === null ? null : place;
}

/**
 * Where the studio itself would stand some things of a wiring, with all others where they are: *Put it
 * back*, *Move all*, and the new place it shows when a wall is gone (`E32`). In the order of the list;
 * none where nothing is free.
 */
export function homesOf(
  { surfaces, sunOn }: WiringGround,
  document: StudioDocument,
  wiring: StudioWiring,
  of: HomeOf,
): readonly WirePlace[] {
  const site = wiringSiteOf(document);
  const boxes = wiring.boxes.flatMap(({ id, model, place }) => {
    const spec = wiring.models.find((each) => each.id === model)?.spec;
    return spec === undefined ? [] : [{ id, place, size: standSizeOf(spec) }];
  });
  const moves = boxes.filter(({ id }) => of === 'all' || (of !== 'meter' && of.box === id));
  const meter = wiring.joins ?? wiring.meter;
  const stood: readonly Stood[] = boxes
    .filter((box) => !moves.includes(box))
    .map(({ place, size }) => ({ place, wideM: size.wideM + size.sideM }));
  const ask: StandsAsk = {
    ...{ document, surfaces, sunOn },
    meter: of === 'meter' ? null : (meter?.at ?? null),
    stood:
      of === 'meter' || meter === undefined
        ? stood
        : [{ place: meter, wideM: METER_ROOM_M }, ...stood],
  };
  const panelsNear = ({ id }: InPlace) =>
    wiring.strings
      .filter(({ to }) => 'box' in to && to.box === id)
      .flatMap(({ runs }) => panelsOfRuns(runs).filter(site.stands).map(site.spot));
  if (of !== 'all' && of !== 'meter') {
    const own = inItsRow(ask, boxes, of.box, meter, boxes.map(panelsNear));
    if (own !== null) return [own];
  }
  const near = of === 'meter' ? stood.map(({ place }) => [place.at]) : moves.map(panelsNear);
  const [first] = boxes;
  let from: StandsAsk['from'];
  if (of === 'all') from = besideMeter(meter);
  else if (of === 'meter' && first !== undefined) {
    // To the left of the first inverter, as a new row has it.
    from = { place: first.place, leftM: METER_ROOM_M + wideOf(first) / 2 };
  }
  const stands = standsOf(
    { ...ask, from },
    moves.map(({ size }) => size),
    near,
  );
  if (stands === null) return [];
  return of === 'meter' ? [stands.meter].flatMap((place) => place ?? []) : stands.boxes;
}

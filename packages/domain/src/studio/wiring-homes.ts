import type { StudioDocument } from './document';
import type { StudioWiring, WirePlace } from './wiring';
import type { WiringGround } from './wiring-ground';
import type { BoxId } from './wiring-ids';
import { panelsOfRuns } from './wiring-runs';
import { wiringSiteOf } from './wiring-site';
import { standSizeOf } from './wiring-stand-size';
import { METER_ROOM_M, type StandsAsk, type Stood, standsOf } from './wiring-stands';

/** What the studio would place anew: one inverter, all of them in their order, or the meter. */
export type HomeOf = { readonly box: BoxId } | 'all' | 'meter';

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
  const panels = moves.map(({ id }) =>
    wiring.strings
      .filter(({ to }) => 'box' in to && to.box === id)
      .flatMap(({ runs }) => panelsOfRuns(runs).map(site.spot)),
  );
  const near = of === 'meter' ? stood.map(({ place }) => [place.at]) : panels;
  const stands = standsOf(
    ask,
    moves.map(({ size }) => size),
    near,
  );
  if (stands === null) return [];
  return of === 'meter' ? [stands.meter].flatMap((place) => place ?? []) : stands.boxes;
}

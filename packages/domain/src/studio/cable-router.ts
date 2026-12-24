import type { WiringMarketFacts } from '../format/wiring-facts';
import { combinerCables, combinerStandsOf } from './cable-combiners';
import { type CableEnd, cableEndOf } from './cable-ends';
import { batteryCables, type GridEnds, gridCables, metresInside } from './cable-grid';
import { cableNetOf } from './cable-ground';
import { type CableLegs, cableRowsOf } from './cable-panels';
import { type OffFrames, stretchesOf } from './cable-stretches';
import { bendsOf, cablesOnBox, type Routing, type StringEnds, stringEnds } from './cable-strings';
import { cableSurfacesOf } from './cable-surfaces';
import { cableTreeOf } from './cable-tree';
import type { CableStretch, GridStands, StringCable, WiringCables } from './cables';
import type { StudioDocument } from './document';
import type { RoofScene } from './roof-scene';
import { endsOnBox, type StudioWiring, type WirePlace } from './wiring';
import { batterySizeOf } from './wiring-battery';
import { gridStandsOf } from './wiring-board-stands';
import { type EarthedCase, earthOf } from './wiring-earth';
import type { EarthFrame } from './wiring-earth-frames';
import { type BoxId, type CableName, cableNameOf, type StringId } from './wiring-ids';
import { cablesOfBox } from './wiring-lanes';
import { COMBINER_CASE, SMALL_CASE, type StandSize, standSizeOf } from './wiring-stand-size';

/**
 * Every cable of a wiring: from each string's two ends to its inverter, and the grid's side
 * (`cable-grid.ts`). A cable runs over what is there: under the panels, down a leg, over the roof's floor
 * and its parapet, down the wall, and in the ground.
 */

export interface CablesAsk {
  readonly document: StudioDocument;
  readonly wiring: StudioWiring;
  readonly scene: RoofScene;
  readonly legs: CableLegs;
  readonly frames: readonly EarthFrame[];
  readonly facts: WiringMarketFacts;
}

/** A string's cable with the metres inside the room of its inverter: both its wires go through it. */
const withRoom = (cable: StringCable, inM: number): StringCable => ({
  ...cable,
  metres: cable.metres + 2 * inM,
  longestM: cable.longestM + inM,
});

/**
 * The cables from the panels to the inverters, and of the lines of small ones to their AC boards; and the
 * strings that no way leads from.
 */
function stringCables(
  routing: Routing,
  { boxes, strings }: Pick<StudioWiring, 'boxes' | 'strings'>,
  { ends: endOf, boards, combiners }: StringGoals,
  bends: ReadonlyMap<string, readonly number[]>,
): Pick<WiringCables, 'strings' | 'stretches' | 'lost'> {
  const ends = stringEnds(routing, strings);
  const made = new Map<StringId, StringCable>();
  const off: OffFrames[] = [];
  const rooms: CableStretch[] = [];
  const route = (own: readonly StringEnds[], end: CableEnd | null | undefined, inM: number) => {
    if (end == null || own.length === 0) return;
    const tree = cableTreeOf(routing.net, end.node);
    const inside: StringId[] = [];
    for (const [string, laid] of cablesOnBox(routing, own, { end, tree, bends })) {
      if (laid === null) continue;
      made.set(string, withRoom(laid.cable, inM));
      off.push({ string, ways: laid.off });
      inside.push(string, string);
    }
    if (inM > 0 && inside.length > 0) rooms.push({ cables: inside, metres: inM });
  };
  const central = new Set(combiners.map(({ box }) => box));
  for (const { strings: ids, end } of combiners) {
    const mine = new Set<string>(ids);
    route(
      ends.filter(({ string }) => mine.has(string.id)),
      end,
      0,
    );
  }
  for (const { id, place } of boxes) {
    if (central.has(id)) continue;
    const own = ends.filter(({ string: { to } }) => endsOnBox(to) && to.box === id);
    route(own, endOf.boxes.get(id), metresInside(place));
  }
  for (const { from, place } of boards) {
    const mine = new Set<string>(from);
    const own = ends.filter(({ string }) => mine.has(string.id));
    route(own, place === null ? null : endOf.put(place), 0);
  }
  return {
    strings: ends.flatMap(({ string }) => made.get(string.id) ?? []),
    stretches: [...stretchesOf(off), ...rooms],
    lost: ends.flatMap(({ string }) => (made.has(string.id) ? [] : [string.id])),
  };
}

/** Where the strings of a wiring end: at an inverter, at a combiner before it, or a line at its AC board. */
interface StringGoals {
  readonly ends: GridEnds;
  readonly boards: GridStands['boards'];
  readonly combiners: readonly {
    readonly box: BoxId;
    readonly strings: readonly StringId[];
    readonly end: CableEnd | null;
  }[];
}

/** Where a cable ends at a thing in its place; `cables`: so many hang side by side there. */
type EndAt = (place: WirePlace, size: StandSize, cables?: number) => CableEnd | null;

/** Where the cables of the inverters and of the batteries begin and end. */
function boxEnds(
  { boxes, models, strings, batteries = [] }: StudioWiring,
  endAt: EndAt,
): Pick<GridEnds, 'boxes' | 'batteries'> {
  const specs = new Map(models.map(({ id, spec }) => [id, spec]));
  const ends = new Map<BoxId, CableEnd>();
  for (const { id, model, place } of boxes) {
    const spec = specs.get(model);
    const mine = strings.filter(({ to }) => endsOnBox(to) && to.box === id).length;
    const end = endAt(
      place,
      spec === undefined ? SMALL_CASE : standSizeOf(spec),
      cablesOfBox(mine),
    );
    if (end !== null) ends.set(id, end);
  }
  const stored = new Map<BoxId | 'ac', CableEnd>();
  for (const battery of batteries) {
    const { joins, place } = battery;
    const end = endAt(place, batterySizeOf(battery));
    if (end !== null) stored.set(joins === 'ac' ? joins : joins.box, end);
  }
  return { boxes: ends, batteries: stored };
}

/**
 * Every case of ours that stands and has a point in the net, with the cable that leaves it; the power
 * company's own meter is theirs.
 */
function earthedCases(
  { boxes, batteries = [] }: StudioWiring,
  { boards, mains, company }: GridStands,
  ends: GridEnds,
): readonly EarthedCase[] {
  const cased = (
    place: WirePlace,
    end: CableEnd | null | undefined,
    cable: CableName,
  ): EarthedCase[] =>
    end == null ? [] : [{ at: place.at, end, insideM: metresInside(place), cable }];
  // One board alone sends its power on by the last way.
  const alone = mains.length === 0;
  const boarded = [
    ...boards.map(({ place, cable }) => ({ place, cable: alone ? ('meter' as const) : cable })),
    ...[...mains, ...company].map(({ place }) => ({ place, cable: 'meter' as const })),
  ];
  return [
    ...boxes.flatMap(({ id, place }) =>
      cased(place, ends.boxes.get(id), cableNameOf({ of: 'box', box: id })),
    ),
    ...batteries.flatMap(({ joins, place }) => {
      const to = joins === 'ac' ? joins : joins.box;
      return cased(place, ends.batteries.get(to), cableNameOf({ of: 'battery', joins: to }));
    }),
    ...boarded.flatMap(({ place, cable }) =>
      place === null ? [] : cased(place, ends.put(place), cable),
    ),
  ];
}

/** The cables of a wiring over the surfaces of its design. */
export function wiringCablesOf(ask: CablesAsk): WiringCables {
  const { document, wiring, scene, legs, frames, facts } = ask;
  const surfaces = cableSurfacesOf(document, scene);
  const net = cableNetOf(surfaces);
  const routing: Routing = { net, surfaces, rowOf: cableRowsOf(document, scene, net, legs) };
  const onGround: number[] = [];
  const endAt: EndAt = (place, size, cables) =>
    cableEndOf(net, surfaces, place, size, onGround, cables);
  const { boxes, batteries } = boxEnds(wiring, endAt);
  const put = new Map<WirePlace, CableEnd | null>();
  const stands = gridStandsOf(document, wiring, surfaces, facts);
  for (const { place } of [...stands.boards, ...stands.mains, ...stands.company]) {
    if (place !== null) put.set(place, endAt(place, SMALL_CASE));
  }
  if (stands.meter !== null) put.set(stands.meter, endAt(stands.meter, SMALL_CASE));
  const bends = bendsOf(routing, wiring, onGround);
  const ends: GridEnds = { boxes, batteries, put: (place) => put.get(place) ?? null };
  const combinerStands = combinerStandsOf(document, wiring, surfaces);
  const combiners = combinerStands.map(({ place }) =>
    place === null ? null : endAt(place, COMBINER_CASE),
  );
  const cables = {
    // Every point stands now: each search sees them all.
    ...stringCables(
      routing,
      wiring,
      {
        ...{ ends, boards: stands.boards },
        combiners: combinerStands.map(({ box, strings }, i) => ({
          ...{ box, strings },
          end: combiners[i] ?? null,
        })),
      },
      bends,
    ),
    combinerStands,
    combiners: combinerCables(net, combinerStands, combiners, boxes, bends),
    ...gridCables(net, wiring, stands, ends, bends),
    batteries: batteryCables(net, wiring, ends, bends),
    stands,
  };
  // Last of all: a pit and the end of a frame are new points of the net, and no other cable goes by them.
  const earth = earthOf({
    ...{ document, wiring, net, surfaces, onGround, frames, rowOf: routing.rowOf },
    cases: earthedCases(wiring, stands, ends),
    combiners: combinerStands.flatMap(({ box, nth }, i) => {
      const end = combiners[i];
      return end == null ? [] : [{ end, cable: cableNameOf({ of: 'combiner', box, nth }) }];
    }),
    begins: cables.strings[0]?.ends[0]?.from ?? null,
    count: facts.earth.pits,
  });
  return { ...cables, earth };
}

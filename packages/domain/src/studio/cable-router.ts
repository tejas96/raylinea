import { combinerCables, combinerStandsOf } from './cable-combiners';
import { dcdbStandsOf, endThroughDcdb } from './cable-dcdb';
import { type CableEnd, cableEndOf } from './cable-ends';
import { batteryCables, type GridEnds, gridCables, metresInside } from './cable-grid';
import { cableNetOf } from './cable-ground';
import { type CableLegs, cableRowsOf } from './cable-panels';
import { type OffFrames, stretchesOf } from './cable-stretches';
import { bendsOf, cablesOnBox, type Routing, type StringEnds, stringEnds } from './cable-strings';
import { cableSurfacesOf } from './cable-surfaces';
import { cableTreeOf } from './cable-tree';
import type { CableStretch, DcdbStand, GridStands, StringCable, WiringCables } from './cables';
import type { StudioDocument } from './document';
import type { RoofScene } from './roof-scene';
import { endsOnBox, type StudioWiring, type WirePlace } from './wiring';
import { batterySizeOf } from './wiring-battery';
import { gridStandsOf } from './wiring-board-stands';
import { earthOf } from './wiring-earth';
import type { EarthFrame } from './wiring-earth-frames';
import type { EarthAsk, EarthedCase } from './wiring-earth-pits';
import { type BoxId, cableNameOf, type StringId } from './wiring-ids';
import { cablesOfBox, cablesOfStrings, stringCountOn } from './wiring-lanes';
import type { WiringRules } from './wiring-lengths';
import { COMBINER_CASE, SMALL_CASE, type StandSize, sizeOfModel } from './wiring-stand-size';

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
  readonly rules: WiringRules;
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
  { ends: endOf, boards, combiners, dcdbs }: StringGoals,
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
    const end = dcdbs.has(id) ? dcdbs.get(id) : endOf.boxes.get(id);
    route(own, end, metresInside(place));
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

/**
 * Where the strings of a wiring end: at an inverter, straight or through its DCDB, at a combiner before it, or a line at
 * its AC board.
 */
interface StringGoals {
  readonly ends: GridEnds;
  readonly boards: GridStands['boards'];
  readonly combiners: readonly {
    readonly box: BoxId;
    readonly strings: readonly StringId[];
    readonly end: CableEnd | null;
  }[];
  /** Of an inverter with a DCDB: its end, with the way on; `null` where nothing leads on from it. */
  readonly dcdbs: ReadonlyMap<BoxId, CableEnd | null>;
}

/** Where a cable ends at a thing in its place; `cables`: so many hang side by side there. */
type EndAt = (place: WirePlace, size: StandSize, cables?: number) => CableEnd | null;

/** Where the cables of the inverters and of the batteries begin and end. */
function boxEnds(
  wiring: StudioWiring,
  boxed: ReadonlySet<BoxId>,
  endAt: EndAt,
): Pick<GridEnds, 'boxes' | 'batteries'> {
  const { boxes, models, batteries = [] } = wiring;
  const ends = new Map<BoxId, CableEnd>();
  for (const { id, model, place } of boxes) {
    // Those of an inverter with a DCDB come down beside that.
    const mine = boxed.has(id) ? 0 : stringCountOn(wiring, id);
    const end = endAt(place, sizeOfModel(models, model), cablesOfBox(mine));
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
 * Every case of ours that has a point in the net, with the cable that leaves it, or for a DCDB the one that leaves its
 * inverter, and those that have none: no place, or a place that is gone. The power company's own meter is theirs.
 */
function earthedCases(
  { boxes, batteries = [] }: StudioWiring,
  { boards, mains, company }: GridStands,
  ends: GridEnds,
  dcdbs: readonly { readonly stand: DcdbStand; readonly end: CableEnd | null }[],
  dcdbStands: readonly DcdbStand[],
): Pick<EarthAsk, 'cases' | 'unplaced'> {
  type Cased = Pick<EarthedCase, 'key' | 'cable'> & {
    readonly place: WirePlace | null;
    readonly end: CableEnd | null | undefined;
  };
  // One board alone sends its power on by the last way.
  const alone = mains.length === 0;
  const put = (place: WirePlace | null) => ({ place, end: place && ends.put(place) });
  const all: readonly Cased[] = [
    ...boxes.map(({ id, place }) => ({
      ...{ key: `box:${id}` as const, cable: cableNameOf({ of: 'box', box: id }) },
      ...{ place, end: ends.boxes.get(id) },
    })),
    // Its wire is as thick as that of its inverter.
    ...dcdbStands.map(({ box, place }) => ({
      ...{ key: `dcdb:${box}` as const, cable: cableNameOf({ of: 'box', box }) },
      ...{ place, end: dcdbs.find(({ stand }) => stand.box === box)?.end },
    })),
    ...batteries.map(({ joins, place }) => {
      const to = joins === 'ac' ? joins : joins.box;
      const cable = cableNameOf({ of: 'battery', joins: to });
      return { key: `battery:${to}` as const, cable, place, end: ends.batteries.get(to) };
    }),
    ...boards.map(({ place, cable }, i) => ({
      ...{ key: `board:${i}` as const, cable: alone ? ('meter' as const) : cable },
      ...put(place),
    })),
    ...mains.map(({ place }, i) => ({
      ...{ key: `main:${i}` as const, cable: 'meter' as const },
      ...put(place),
    })),
    ...company.map(({ kind, place }) => ({
      ...{ key: `company:${kind}` as const, cable: 'meter' as const },
      ...put(place),
    })),
  ];
  return {
    cases: all.flatMap(({ key, cable, place, end }): EarthedCase[] =>
      place === null || end == null
        ? []
        : [{ key, cable, at: place.at, end, insideM: metresInside(place) }],
    ),
    unplaced: all.flatMap(({ key, place, end }) => (place === null || end == null ? [key] : [])),
  };
}

/** The cables of a wiring over the surfaces of its design. */
export function wiringCablesOf(ask: CablesAsk): WiringCables {
  const { document, wiring, scene, legs, frames, rules } = ask;
  const { facts } = rules;
  const surfaces = cableSurfacesOf(document, scene);
  const net = cableNetOf(surfaces);
  const routing: Routing = { net, surfaces, rowOf: cableRowsOf(document, scene, net, legs) };
  const onGround: number[] = [];
  const endAt: EndAt = (place, size, cables) =>
    cableEndOf(net, surfaces, place, size, onGround, cables);
  const stands = gridStandsOf(document, wiring, surfaces, facts);
  const combinerStands = combinerStandsOf(document, wiring, surfaces);
  const dcdbs = dcdbStandsOf({ document, surfaces, rules }, wiring, { stands, combinerStands });
  const boxed = new Set(dcdbs.flatMap(({ box, place }) => (place === null ? [] : [box])));
  const { boxes, batteries } = boxEnds(wiring, boxed, endAt);
  const put = new Map<WirePlace, CableEnd | null>();
  for (const { place } of [...stands.boards, ...stands.mains, ...stands.company]) {
    if (place !== null) put.set(place, endAt(place, SMALL_CASE));
  }
  if (stands.meter !== null) put.set(stands.meter, endAt(stands.meter, SMALL_CASE));
  const boxPlaces = new Map(wiring.boxes.map(({ id, place }) => [id, place]));
  const dcdbEnds = dcdbs.flatMap((stand) => {
    if (stand.place === null) return [];
    const hang = cablesOfStrings(stringCountOn(wiring, stand.box));
    const end = endAt(stand.place, SMALL_CASE, hang);
    return [{ stand, place: stand.place, end }];
  });
  const bends = bendsOf(routing, wiring, onGround);
  const ends: GridEnds = { boxes, batteries, put: (place) => put.get(place) ?? null };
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
        dcdbs: new Map(
          dcdbEnds.map(({ stand: { box }, place, end }) => {
            const [to, at] = [boxes.get(box), boxPlaces.get(box)];
            if (end === null || to === undefined || at === undefined) return [box, null];
            return [box, endThroughDcdb(net, surfaces, { place, end }, { place: at, end: to })];
          }),
        ),
      },
      bends,
    ),
    ...{ combinerStands, dcdbs },
    combiners: combinerCables(net, combinerStands, combiners, boxes, bends),
    ...gridCables(net, wiring, stands, ends, bends),
    batteries: batteryCables(net, wiring, ends, bends),
    stands,
  };
  // Last of all: a pit and the end of a frame are new points of the net, and no other cable goes by them.
  const { cases, unplaced } = earthedCases(wiring, stands, ends, dcdbEnds, dcdbs);
  const atPanels = combinerStands.map(({ box, nth }, i) => ({
    ...{ key: `combiner:${i}` as const, end: combiners[i] ?? null },
    cable: cableNameOf({ of: 'combiner', box, nth }),
  }));
  const earth = earthOf({
    ...{ document, wiring, net, surfaces, onGround, frames, rowOf: routing.rowOf, cases },
    unplaced: [...unplaced, ...atPanels.flatMap(({ key, end }) => (end === null ? [key] : []))],
    combiners: atPanels.flatMap(({ end, ...rest }) => (end === null ? [] : [{ ...rest, end }])),
    begins: cables.strings[0]?.ends[0]?.from ?? null,
    rule: facts.earth,
  });
  return { ...cables, earth };
}

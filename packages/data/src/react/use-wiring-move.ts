'use client';
import {
  type BoxId,
  SMALL_CASE,
  type StandSize,
  type StudioWiring,
  standSizeOf,
  thingMoved,
  type WiredThing,
  type WirePlace,
} from '@raylinea/domain';
import {
  type CableSurfaces,
  type PlacedThing,
  placeReadOf,
  placeUnder,
  rowUnder,
  type Touched,
  type WiringOn,
  wallOfPlace,
} from '@raylinea/domain/studio-kernel';
import { useMemo, useState } from 'react';
import type { PanelGround } from './use-panel-design';
import { useWiringAsk } from './use-wiring-ask';
import type { WiringWorks } from './use-wiring-works';
import type { MoveView } from './wiring-parts-shown';

/** A thing in hand: an inverter, all of them, the meter or a board. */
export type InHand = WiredThing | { readonly of: 'all' };

/** Where a thing of the wiring stands on the screen; the studio's own place for a board nobody moved. */
export function standsAt({ wiring, cables }: WiringWorks, thing: InHand): WirePlace | null {
  switch (thing.of) {
    case 'all':
      return wiring.boxes[0]?.place ?? null;
    case 'box':
      return wiring.boxes.find(({ id }) => id === thing.box)?.place ?? null;
    case 'meter':
      return wiring.meter ?? cables?.stands.meter ?? null;
    case 'joins':
      return wiring.joins ?? null;
    case 'board': {
      const [first] = thing.board.boxes;
      const nth = wiring.boxes.findIndex(({ id }) => id === first);
      const { stands } = cables ?? {};
      return thing.board.kind === 'main'
        ? (stands?.main ?? null)
        : (stands?.boards[Math.floor(Math.max(0, nth) / BOARD_OF)] ?? null);
    }
  }
}
const BOARD_OF = 6;

const sizeOf = ({ wiring }: WiringWorks, box: BoxId): StandSize => {
  const model = wiring.boxes.find(({ id }) => id === box)?.model;
  const spec = wiring.models.find(({ id }) => id === model)?.spec;
  return spec === undefined ? SMALL_CASE : standSizeOf(spec);
};

/** All else that stands already: a thing in hand may not go where one of them is. */
function othersOf(works: WiringWorks, thing: InHand): readonly PlacedThing[] {
  const { wiring, cables } = works;
  if (thing.of === 'all') return [];
  const boxes = wiring.boxes
    .filter(({ id }) => thing.of !== 'box' || thing.box !== id)
    .map(({ id, place }): PlacedThing => ({ place, size: sizeOf(works, id) }));
  const meter = thing.of === 'meter' ? null : (cables?.stands.meter ?? null);
  return meter === null ? boxes : [...boxes, { place: meter, size: SMALL_CASE }];
}

/** The wiring with the thing in hand under the finger, or why it cannot be there. */
function heldUnder(
  works: WiringWorks,
  surfaces: CableSurfaces,
  thing: InHand,
  at: Touched,
): {
  readonly wiring: StudioWiring;
  readonly refused: MoveView['refused'];
  readonly warns: MoveView['warns'];
} {
  const { document, wiring } = works;
  const was = standsAt(works, thing);
  const from: WirePlace = was ?? { on: 'ground', at: at.at, faceDeg: 0, setBy: 'person' };
  if (thing.of === 'all') {
    const sizes = wiring.boxes.map(({ id }) => sizeOf(works, id));
    const places = rowUnder(surfaces, at, sizes, from);
    const reads = places.map((place, i) => {
      const size = sizes[i] ?? SMALL_CASE;
      const others = places.flatMap((other, k) =>
        k === i ? [] : [{ place: other, size: sizes[k] ?? SMALL_CASE }],
      );
      return placeReadOf(document, surfaces, { place, size }, others);
    });
    const next = places.reduce((made, place, i) => {
      const box = wiring.boxes[i];
      return box === undefined ? made : thingMoved(made, { of: 'box', box: box.id }, place);
    }, wiring);
    return {
      wiring: next,
      refused: reads.find(({ refused }) => refused !== null)?.refused ?? null,
      warns: [...new Set(reads.flatMap(({ warns }) => warns))],
    };
  }
  const size = thing.of === 'box' ? sizeOf(works, thing.box) : SMALL_CASE;
  const place = placeUnder(surfaces, at, size, from);
  const read = placeReadOf(document, surfaces, { place, size }, othersOf(works, thing));
  return { ...read, wiring: thingMoved(wiring, thing, place) };
}

const samePlace = (a: WirePlace | null, b: WirePlace | null): boolean => {
  if (a === null || b === null || a.on !== b.on) return a === b;
  const near = Math.hypot(a.at.east - b.at.east, a.at.north - b.at.north) < NEAR_M;
  return near && ('upM' in a ? a.upM : 0) - ('upM' in b ? b.upM : 0) < NEAR_M;
};
const NEAR_M = 0.1;

/** What *Move* holds: the thing under the finger, whether it can be there, and the place of the studio's own. */
export function useWiringMove(input: {
  readonly thing: InHand | null;
  /** The wiring on the screen. */
  readonly works: WiringWorks | null;
  /** The wiring that stands, without what a finger still changes: the studio's own places are of it. */
  readonly wiring: StudioWiring | null;
  readonly surfaces: CableSurfaces | null;
  readonly ground: PanelGround | null;
  readonly on: WiringOn | null;
  readonly tries: number;
}) {
  const { thing, works, wiring, surfaces, ground, on, tries } = input;
  const [no, setNo] = useState<{
    readonly why: NonNullable<MoveView['refused']>;
    readonly at: Touched;
  } | null>(null);
  const homesAsk = useMemo(() => {
    if (thing === null || on === null || wiring === null) return null;
    if (thing.of === 'joins' || thing.of === 'board') return null;
    const of = thing.of === 'box' ? { box: thing.box } : thing.of;
    return { ...on, wiring, of };
  }, [thing, on, wiring]);
  const homes = useWiringAsk('homes', ground, homesAsk, tries);
  const wallsAsk = useMemo(
    () => (thing === null || on === null ? null : { ...on, wiring: null }),
    [thing, on],
  );
  const walls = useWiringAsk('walls', ground, wallsAsk, tries);
  const stands = thing === null || works === null ? null : standsAt(works, thing);
  const home = homes.coming ? null : (homes.answer?.[0] ?? null);
  /** Under the finger: the wiring with it there; the one before stays where it cannot be. */
  const under = (at: Touched): StudioWiring | null => {
    if (thing === null || works === null || surfaces === null) return null;
    const held = heldUnder(works, surfaces, thing, at);
    setNo(held.refused === null ? null : { why: held.refused, at });
    return held.refused === null ? held.wiring : null;
  };
  /** The hours of sun of a wall where a thing hangs. */
  const hoursAt = (place: WirePlace | null): number | null => {
    if (place === null || surfaces === null || walls.answer === null) return null;
    if (place.on === 'inside') return 0;
    const at = place.on === 'wall' ? wallOfPlace(surfaces, place) : null;
    if (at === null) return null;
    const { from, along } = at.wall;
    const mine = walls.answer.find(
      ({ wall }) =>
        wall.from.east === from.east &&
        wall.from.north === from.north &&
        wall.along.east === along.east,
    );
    return (mine?.metres[Math.round(at.alongM)] ?? mine?.metres.at(-1))?.hours ?? null;
  };
  return {
    under,
    stands,
    no: thing === null ? null : no,
    letGo: () => setNo(null),
    walls: walls.answer,
    hoursAt,
    /** The studio's own places, where they are not where the thing stands now. */
    homes: home !== null && !samePlace(home, stands) ? (homes.answer ?? null) : null,
  };
}

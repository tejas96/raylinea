'use client';
import {
  type BoxPlaceRead,
  type InHand,
  othersPlaced,
  placeGiven,
  placeOfThing,
  rowSizeOf,
  SMALL_CASE,
  type StudioWiring,
  sizeOfThing,
  type Touched,
  thingMoved,
  type WirePlace,
} from '@raylinea/domain';
import {
  type CableSurfaces,
  combinerStandsOf,
  dcdbStandsOf,
  gridStandsOf,
  placeReadOf,
  placeUnder,
  rowUnder,
  stillInside,
  type WiringAskOf,
  type WiringOn,
  wallOfPlace,
} from '@raylinea/domain/studio-kernel';
import { useCallback, useMemo, useState } from 'react';
import type { PanelGround } from './use-panel-design';
import { useWiringAsk } from './use-wiring-ask';
import type { WiringWorks } from './use-wiring-works';
import type { MoveOpened } from './wiring-move-back';
import type { MoveView } from './wiring-move-shown';

/** Where a thing of the wiring stands on the screen; the studio's own place for a board nobody moved. */
export const standsAt = ({ wiring, cables }: WiringWorks, thing: InHand): WirePlace | null =>
  thing.of === 'all' ? (wiring.boxes[0]?.place ?? null) : placeOfThing(wiring, cables, thing);

/** Why a row of inverters cannot be there: what is under the finger, else that the others find no room. */
const refusedOfRow = (reads: readonly Pick<BoxPlaceRead, 'refused'>[]): MoveView['refused'] =>
  reads.every(({ refused }) => refused === null) ? null : (reads[0]?.refused ?? 'no_room');

/** The wiring with the thing in hand under the finger, or why it cannot be there. */
function heldUnder(
  works: WiringWorks,
  /** The wiring that stands: where the thing was before the finger took it. */
  { wiring: before, stood }: { readonly wiring: StudioWiring; readonly stood: WirePlace | null },
  surfaces: CableSurfaces,
  thing: InHand,
  at: Touched,
): {
  readonly wiring: StudioWiring;
  readonly refused: MoveView['refused'];
  readonly warns: MoveView['warns'];
} {
  const { document } = works;
  const was = standsAt(works, thing);
  const from: WirePlace = was ?? { on: 'ground', at: at.at, faceDeg: 0, setBy: 'person' };
  if (thing.of === 'all') {
    const boxed = new Set(works.cables?.dcdbs.map(({ box }) => box));
    const sizes = before.boxes.map(({ id }) => {
      return rowSizeOf(sizeOfThing(before, { of: 'box', box: id }), boxed.has(id));
    });
    const places = rowUnder(surfaces, at, sizes, from).map((place, i) =>
      stillInside(place, before.boxes[i]?.place ?? place),
    );
    const reads = places.map((place, i) => {
      const size = sizes[i] ?? SMALL_CASE;
      const others = places.flatMap((other, k) =>
        k === i ? [] : [{ place: other, size: sizes[k] ?? SMALL_CASE }],
      );
      return placeReadOf(document, surfaces, { place, size }, others);
    });
    const next = places.reduce((made, place, i) => {
      const box = before.boxes[i];
      return box === undefined ? made : thingMoved(made, { of: 'box', box: box.id }, place);
    }, before);
    return {
      wiring: next,
      refused: refusedOfRow(reads),
      warns: [...new Set(reads.flatMap(({ warns }) => warns))],
    };
  }
  const size = sizeOfThing(before, thing);
  const place = stillInside(
    placeUnder(surfaces, at, size, from),
    placeGiven(before, thing) ?? from,
  );
  const others = othersPlaced(works.wiring, works.cables, thing);
  const read = placeReadOf(document, surfaces, { place, size }, others);
  return { ...read, wiring: thingMoved(before, thing, place, stood) };
}

const samePlace = (a: WirePlace | null, b: WirePlace | null): boolean => {
  if (a === null || b === null || a.on !== b.on) return a === b;
  const near = Math.hypot(a.at.east - b.at.east, a.at.north - b.at.north) < NEAR_M;
  return near && Math.abs(('upM' in a ? a.upM : 0) - ('upM' in b ? b.upM : 0)) < NEAR_M;
};
const NEAR_M = 0.1;

type HomesOf = WiringAskOf<'homes'>['of'];
const sameHeld = (a: HomesOf, b: HomesOf): boolean =>
  typeof a === 'object' && typeof b === 'object'
    ? JSON.stringify(a) === JSON.stringify(b)
    : a === b;

/** Whether the thing in hand stands where it cannot be, or its wall, its roof or its room is gone. */
const standsBad = ({ faults, read }: WiringWorks, thing: InHand): boolean =>
  faults.some((fault) => {
    if (fault.kind === 'meter_gone') return fault.of === thing.of;
    if (fault.kind === 'battery') {
      const bad = fault.fault === 'gone' || fault.fault === 'blocked';
      return bad && thing.of === 'battery' && fault.joins === thing.joins;
    }
    if (fault.kind !== 'blocked' && fault.kind !== 'gone') return false;
    return (
      thing.of === 'all' ||
      (thing.of === 'box' && fault.box === read.boxes.find(({ box }) => box.id === thing.box)?.nth)
    );
  });

/** The wiring as *Move* opened, kept while it holds the same thing. */
function useMoveOpened(
  thing: InHand | null,
  wiring: StudioWiring | null,
  works: WiringWorks | null,
): MoveOpened | null {
  const [opened, setOpened] = useState<MoveOpened | null>(null);
  const now =
    thing === null || wiring === null || works === null
      ? null
      : { thing, wiring, well: !standsBad(works, thing) };
  if ((now?.thing ?? null) === (opened?.thing ?? null)) return opened;
  setOpened(now);
  return now;
}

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
  /** An offer is laid anew from its meter: that has no other place of the studio's own. */
  readonly offering: boolean;
}) {
  const { thing, works, wiring, surfaces, ground, on, tries, offering } = input;
  const document = works?.document ?? null;
  const anew = offering && thing?.of === 'meter';
  const [no, setNo] = useState<{
    readonly why: NonNullable<MoveView['refused']>;
    readonly at: Touched;
  } | null>(null);
  const opened = useMoveOpened(thing, wiring, works);
  const homesAsk = useMemo(() => {
    if (thing === null || on === null || wiring === null || anew) return null;
    if (thing.of === 'joins' || thing.of === 'board') return null;
    if (thing.of === 'battery') return { ...on, wiring, of: { battery: thing.joins } };
    return { ...on, wiring, of: thing.of === 'box' ? { box: thing.box } : thing.of };
  }, [thing, on, wiring, anew]);
  const homes = useWiringAsk('homes', ground, homesAsk, tries);
  const wallsAsk = useMemo(
    () => (thing === null || on === null ? null : { ...on, wiring: null }),
    [thing, on],
  );
  const walls = useWiringAsk('walls', ground, wallsAsk, tries);
  const stands = thing === null || works === null ? null : standsAt(works, thing);
  // A board nobody moved is not in the design: where it stood says which bends its cables leave behind.
  const homeOf = useCallback(
    (of: StudioWiring): WirePlace | null => {
      if (thing?.of !== 'board' || surfaces === null || on === null || document === null)
        return null;
      const stands = gridStandsOf(document, of, surfaces, on.rules.facts);
      const combinerStands = combinerStandsOf(document, of, surfaces);
      const dcdbs = dcdbStandsOf({ document, surfaces, rules: on.rules }, of, {
        ...{ stands, combinerStands },
      });
      return placeOfThing(of, { stands, combinerStands, dcdbs }, thing);
    },
    [thing, document, surfaces, on],
  );
  const stood = useMemo(() => (wiring === null ? null : homeOf(wiring)), [wiring, homeOf]);
  // While the thing moves, the place found for it before still is its own: *Put it back* never comes and goes.
  const own = homes.of !== null && homesAsk !== null && sameHeld(homes.of.of, homesAsk.of);
  const home = own ? (homes.answer?.[0] ?? null) : null;
  /** Under the finger: the wiring with it there; the one before stays where it cannot be. */
  const under = (at: Touched): StudioWiring | null => {
    if (thing === null || works === null || surfaces === null) return null;
    const before = { wiring: wiring ?? works.wiring, stood };
    const held = heldUnder(works, before, surfaces, thing, at);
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
    ...{ stood, homeOf, opened },
    no: thing === null ? null : no,
    letGo: () => setNo(null),
    anew,
    walls: walls.answer,
    hoursAt,
    /** The studio's own places, where they are not where the thing stands now. */
    homes: home !== null && !samePlace(home, stands) ? (homes.answer ?? null) : null,
  };
}

'use client';
import {
  boardsOf,
  type CableName,
  type CableWay,
  cableNamed,
  cableNameOf,
  faultTone,
  type PanelAt,
  panelsMoved,
  panelsOfRuns,
  SMALL_CASE,
  type StudioDocument,
  type StudioWiring,
  standSizeOf,
  stringHolds,
  type WirePlace,
  type WiringFoot,
} from '@raylinea/domain';
import { type CableSurfaces, earthPitsOf, wiredPoseOf } from '@raylinea/domain/studio-kernel';
import { useEffect, useMemo, useRef, useState } from 'react';
import { panelsOff } from './use-wiring-lost';
import type { InHand, useWiringMove } from './use-wiring-move';
import type { WiringWorks } from './use-wiring-works';
import { cableDotsOf } from './wiring-dots';
import {
  type BoxDrawn,
  type CableDrawn,
  type DrawnTone,
  NO_WIRING_DRAWN,
  type StringDrawn,
  type ThingDrawn,
  type WiringDrawn,
} from './wiring-drawn';
import { lanesOf, pointsInLane } from './wiring-lanes';

/** The panels that changed their string since the wiring before: they flash once. */
function useWiringFlash(here: boolean, wiring: StudioWiring | null): WiringDrawn['flash'] {
  const before = useRef<StudioWiring | null>(null);
  const [flash, setFlash] = useState<WiringDrawn['flash']>(null);
  useEffect(() => {
    const was = before.current;
    before.current = wiring;
    if (!here || was === null || wiring === null || was.strings === wiring.strings) return;
    const byString = ({ strings }: StudioWiring) =>
      new Map(strings.map(({ id, runs }) => [id, panelsOfRuns(runs)]));
    const panels = panelsMoved(byString(was), byString(wiring));
    setFlash((last) => ({ panels, id: (last?.id ?? 0) + 1 }));
  }, [here, wiring]);
  return flash;
}

/** The string whose part of the step stands at the foot. */
function stringOf(foot: WiringFoot | null): string | null {
  if (foot?.kind === 'string') return foot.string;
  const named = foot?.kind === 'cable' ? cableNamed(foot.cable) : null;
  return named?.of === 'string' ? named.string : null;
}

function stringsDrawn({ read }: WiringWorks, picked: string | null): readonly StringDrawn[] {
  return read.strings.map(({ string, nth, panels, faults }) => {
    const [worst] = faults;
    const tone: DrawnTone = worst === undefined ? null : stringHolds(worst) ? 'red' : 'amber';
    const mine = string.id === picked;
    return { id: string.id, nth, panels, tone, faint: picked !== null && !mine, picked: mine };
  });
}

/** Every cable by the name a tap opens; the grid's side steps back while a string is in hand. */
function cablesDrawn(works: WiringWorks, foot: WiringFoot | null): readonly CableDrawn[] {
  const { cables, read } = works;
  if (cables === null) return [];
  const picked = stringOf(foot);
  const open: CableName | null = foot?.kind === 'cable' ? foot.cable : null;
  const nths = new Map(read.strings.map(({ string, nth }) => [string.id, nth]));
  const lanes = lanesOf(cables);
  const drawnIn = (way: CableWay) => pointsInLane(way, lanes.get(way) ?? 0);
  const strings = cables.strings.flatMap(({ string, ends, jumps }) => {
    const nth = nths.get(string);
    if (nth === undefined) return [];
    const cable = cableNameOf({ of: 'string', string });
    const mine = string === picked;
    return [...ends, ...jumps].map((way) => ({
      ...{ cable, nth, picked: mine, faint: picked !== null && !mine },
      points: drawnIn(way),
    }));
  });
  const grid = cables.grid.flatMap(({ goes, boxes, way }) => {
    const [box] = boxes;
    if (box === undefined) return [];
    const named: CableName =
      goes === 'to_meter'
        ? 'meter'
        : cableNameOf({ of: goes === 'to_board' ? 'box' : 'board', box });
    const mine = named === open;
    const faint = picked !== null && !mine;
    return [{ cable: named, nth: null, points: drawnIn(way), picked: mine, faint }];
  });
  return [...strings, ...grid];
}

function boxesDrawn(
  { read, faults }: WiringWorks,
  surfaces: CableSurfaces,
  hand: InHand | null,
  open: string | null,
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
    return [{ id, nth: load.nth, kw: load.spec?.acKw ?? null, pose, size, tone, picked }];
  });
}

/** The boards, the main panel and the meter, where they stand. */
function thingsDrawn(
  { wiring, cables }: WiringWorks,
  surfaces: CableSurfaces,
  hand: InHand | null,
): readonly ThingDrawn[] {
  if (cables === null) return [];
  const { boards, main, meter } = cables.stands;
  const one = (
    what: ThingDrawn['what'],
    key: string,
    thing: InHand,
    place: WirePlace | null | undefined,
  ): readonly ThingDrawn[] => {
    const pose = place == null ? null : wiredPoseOf(surfaces, place, SMALL_CASE);
    if (pose === null) return [];
    const guess = what === 'meter' && wiring.meter?.setBy !== 'person';
    const picked = hand !== null && hand.of === thing.of && what === 'meter';
    return [{ key, what, thing, pose, size: SMALL_CASE, guess, picked }];
  };
  const groups = boardsOf(wiring.boxes).map((boxes) => boxes.map(({ id }) => id));
  const all = wiring.boxes.map(({ id }) => id);
  return [
    ...groups.flatMap((boxes, i) =>
      one('ac', `ac:${i}`, { of: 'board', board: { kind: 'ac', boxes } }, boards[i]),
    ),
    ...one('main', 'main', { of: 'board', board: { kind: 'main', boxes: all } }, main),
    ...one('joins', 'joins', { of: 'joins' }, wiring.joins),
    ...one('meter', 'meter', { of: 'meter' }, meter ?? wiring.meter),
  ];
}

const NO_PANELS: readonly PanelAt[] = [];

/** The studio's own places for an inverter whose wall is gone: they show in blue. */
function homesDrawn(
  works: WiringWorks | null,
  surfaces: CableSurfaces | null,
  thing: InHand | null,
  homes: readonly WirePlace[] | null,
): WiringDrawn['homes'] {
  if (works === null || surfaces === null || homes === null || thing?.of !== 'box') return [];
  if (works.places.get(thing.box)?.gone !== true) return [];
  const spec = works.read.boxes.find(({ box }) => box.id === thing.box)?.model.spec;
  const size = spec === undefined ? SMALL_CASE : standSizeOf(spec);
  return homes.flatMap((home) => {
    const pose = wiredPoseOf(surfaces, home, size);
    return pose === null ? [] : [{ pose, size }];
  });
}

/** What a finger does on the house while a part of the step stands. */
function handOf(foot: WiringFoot | null, editable: boolean): WiringDrawn['hand'] {
  if (!editable) return null;
  if (foot?.kind === 'move') return 'carry';
  if (foot?.kind === 'earth') return 'dig';
  return foot?.kind === 'string' ? 'paint' : null;
}

/** What the 3D draws of the Wiring step. */
export function useWiringDrawn(input: {
  readonly here: boolean;
  readonly offering: boolean;
  readonly works: WiringWorks | null;
  readonly foot: WiringFoot | null;
  readonly surfaces: CableSurfaces | null;
  readonly move: ReturnType<typeof useWiringMove>;
  readonly editable: boolean;
  /** The design as it stands, and the one an offer for fewer panels leaves. */
  readonly document: StudioDocument | null;
  readonly fewer: StudioDocument | null;
  /** How many earth pits the market asks for. */
  readonly pits: number;
}): WiringDrawn {
  const { here, offering, works, foot, surfaces, move, editable, document, fewer } = input;
  const flash = useWiringFlash(here && !offering, offering ? null : (document?.wiring ?? null));
  const thing = foot?.kind === 'move' ? foot.thing : null;
  const strings = useMemo(
    () => (works === null ? [] : stringsDrawn(works, stringOf(foot))),
    [works, foot],
  );
  const cables = useMemo(() => (works === null ? [] : cablesDrawn(works, foot)), [works, foot]);
  const openBox = foot?.kind === 'box' || foot?.kind === 'remove' ? foot.box : null;
  const boxes = useMemo(
    () => (works === null || surfaces === null ? [] : boxesDrawn(works, surfaces, thing, openBox)),
    [works, surfaces, thing, openBox],
  );
  const things = useMemo(
    () => (works === null || surfaces === null ? [] : thingsDrawn(works, surfaces, thing)),
    [works, surfaces, thing],
  );
  const cable = foot?.kind === 'cable' && editable ? foot.cable : null;
  const dots = useMemo(
    () => (works === null || cable === null ? [] : cableDotsOf(works, cable)),
    [works, cable],
  );
  const earth = foot?.kind === 'earth';
  const pits = useMemo(
    () =>
      works === null || surfaces === null || !earth
        ? []
        : earthPitsOf({ ...works, surfaces, count: input.pits }),
    [works, surfaces, earth, input.pits],
  );
  const off = useMemo(() => panelsOff(document, fewer), [document, fewer]);
  const { no, walls, homes: places } = move;
  const homes = useMemo(
    () => homesDrawn(works, surfaces, thing, places),
    [works, surfaces, thing, places],
  );
  // An offer is nobody's yet: its earth is only read.
  const hand = offering && earth ? null : handOf(foot, editable);
  return useMemo((): WiringDrawn => {
    // Another step sees the inverters that stand, and nothing else of the wiring.
    if (!here) return boxes.length === 0 ? NO_WIRING_DRAWN : { ...NO_WIRING_DRAWN, boxes };
    return {
      ...{ here, strings, cables, boxes, things, off, homes, dots, pits },
      look: offering ? 'offer' : 'wiring',
      free: works?.read.free ?? NO_PANELS,
      flash: offering ? null : flash,
      walls: thing?.of === 'box' || thing?.of === 'all' ? walls : null,
      no: no === null ? null : { why: no.why, at: { ...no.at.at, up: no.at.upM } },
      hand,
    };
  }, [
    here,
    strings,
    cables,
    boxes,
    things,
    off,
    homes,
    dots,
    pits,
    offering,
    works,
    flash,
    thing,
    walls,
    no,
    hand,
  ]);
}

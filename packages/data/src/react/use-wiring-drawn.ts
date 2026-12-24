'use client';
import {
  type CableName,
  type CableWay,
  cableNamed,
  cableNameOf,
  type InHand,
  type PanelAt,
  panelKey,
  panelsMoved,
  panelsOfRuns,
  type StudioDocument,
  type StudioWiring,
  sizeOfThing,
  stringHolds,
  type WirePlace,
  type WiringCables,
  type WiringFoot,
  type WiringRead,
} from '@raylinea/domain';
import { type CableSurfaces, wiredPoseOf } from '@raylinea/domain/studio-kernel';
import { useEffect, useMemo, useRef, useState } from 'react';
import { panelsIn, panelsOff } from './use-wiring-lost';
import type { useWiringMove } from './use-wiring-move';
import type { WiringWorks } from './use-wiring-works';
import { cableDotsOf } from './wiring-dots';
import {
  type CableDrawn,
  type DrawnTone,
  NO_WIRING_DRAWN,
  type PitDrawn,
  type StringDrawn,
  type WiringDrawn,
} from './wiring-drawn';
import { earthLanesOf, lanesOf, pointsInLane } from './wiring-lanes';
import { boxesDrawn, thingsDrawn } from './wiring-things-drawn';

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
  if (foot?.kind === 'string' || foot?.kind === 'shade') return foot.string;
  const named = foot?.kind === 'cable' ? cableNamed(foot.cable) : null;
  return named?.of === 'string' ? named.string : null;
}

function stringsDrawn(
  strings: WiringRead['strings'],
  picked: string | null,
): readonly StringDrawn[] {
  return strings.map(({ string, nth, panels, faults }) => {
    const [worst] = faults;
    const tone: DrawnTone = worst === undefined ? null : stringHolds(worst) ? 'red' : 'amber';
    const mine = string.id === picked;
    return { id: string.id, nth, panels, tone, faint: picked !== null && !mine, picked: mine };
  });
}

/** Every cable by the name a tap opens; the others step back while a string is in hand, all of them while the earth is. */
function cablesDrawn(
  cables: WiringCables,
  read: WiringRead['strings'],
  foot: WiringFoot | null,
): readonly CableDrawn[] {
  const picked = stringOf(foot);
  const open: CableName | null = foot?.kind === 'cable' ? foot.cable : null;
  const back = picked !== null || foot?.kind === 'earth';
  const nths = new Map(read.map(({ string, nth }) => [string.id, nth]));
  const lanes = lanesOf(cables);
  const drawnIn = (way: CableWay, out = false) => pointsInLane(way, lanes.get(way) ?? 0, out);
  const strings = cables.strings.flatMap(({ string, ends, jumps }) => {
    const nth = nths.get(string);
    if (nth === undefined) return [];
    const cable = cableNameOf({ of: 'string', string });
    const mine = string === picked;
    return [...ends, ...jumps].map((way) => ({
      ...{ cable, nth, picked: mine, faint: back && !mine },
      points: drawnIn(way),
    }));
  });
  const own = (cable: CableName, way: CableWay, out = false): CableDrawn => {
    const mine = cable === open;
    const faint = back && !mine;
    return { cable, nth: null, points: drawnIn(way, out), picked: mine, faint };
  };
  return [
    ...strings,
    ...cables.combiners.map(({ box, nth, way }) =>
      own(cableNameOf({ of: 'combiner', box, nth }), way),
    ),
    ...cables.batteries.map(({ box, way }) => own(cableNameOf({ of: 'battery', joins: box }), way)),
    // A board has the one cable of an inverter: that ends in its middle.
    ...cables.grid.map(({ cable, way }) => own(cable, way, true)),
  ];
}

const NO_PITS: readonly PitDrawn[] = [];
const NO_WIRES: WiringDrawn['earth'] = [];

/** The pits and the green wires, while their card stands. A pit in hand is where the finger holds it: its wires follow. */
function useEarthDrawn(works: WiringWorks | null, shown: boolean) {
  const earth = shown ? (works?.cables?.earth ?? null) : null;
  const moved = works?.wiring.pits;
  const pits = useMemo(() => {
    if (earth === null) return NO_PITS;
    return earth.pits.map(({ of, at }): PitDrawn => {
      const kept = (moved ?? []).findIndex((pit) => pit.of === of && pit.box === undefined);
      return { of, at: moved?.[kept]?.at ?? at, kept: kept < 0 ? null : kept };
    });
  }, [earth, moved]);
  const wires = useMemo(() => {
    if (earth === null) return NO_WIRES;
    const lanes = earthLanesOf(earth.wires);
    // The two of a lightning rod part on their way: their sides are told from the rod, where they lie together.
    return earth.wires.map(({ part, way }) =>
      pointsInLane(way, lanes.get(way) ?? 0, part === 'lightning'),
    );
  }, [earth]);
  return { pits, wires };
}

const NO_PANELS: readonly PanelAt[] = [];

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
function homesDrawn(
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

/** What a finger does on the house while a part of the step stands. */
function handOf(foot: WiringFoot | null, editable: boolean): WiringDrawn['hand'] {
  if (!editable) return null;
  if (foot?.kind === 'move') return 'carry';
  if (foot?.kind === 'earth') return 'dig';
  return foot?.kind === 'string' ? 'paint' : null;
}

/** Past so many small parts a mark on each says nothing, and the picture is full of them. */
const PARTS_MARKED = 60;

/**
 * The strings with their cables, the small parts under them, and the shaded panels of the one whose shade is in hand. Of what is carried
 * only the places are new: neither a string nor a cable is drawn again for it.
 */
function useStringsDrawn(
  works: WiringWorks | null,
  foot: WiringFoot | null,
  shades: ReadonlyMap<string, number>,
): Pick<WiringDrawn, 'strings' | 'cables' | 'dark' | 'parts'> {
  const read = works?.read.strings ?? null;
  const ways = works?.cables ?? null;
  const strings = useMemo(
    () => (read === null ? [] : stringsDrawn(read, stringOf(foot))),
    [read, foot],
  );
  const cables = useMemo(
    () => (read === null || ways === null ? [] : cablesDrawn(ways, read, foot)),
    [read, ways, foot],
  );
  const shaded = foot?.kind === 'shade' ? foot.string : null;
  const dark = useMemo(() => {
    const mine = read?.find(({ string }) => string.id === shaded);
    return mine?.panels.filter((panel) => shades.has(panelKey(panel))) ?? NO_PANELS;
  }, [read, shaded, shades]);
  const under =
    foot === null || foot.kind === 'shade' ? works?.wiring.optimisers?.under : undefined;
  const parts = useMemo(() => {
    const panels = panelsOfRuns(under ?? []);
    return panels.length > PARTS_MARKED ? NO_PANELS : panels;
  }, [under]);
  return { strings, cables, dark, parts };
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
  /** The panels in shade for much of the day. */
  readonly shades: ReadonlyMap<string, number>;
  /** No inverter takes these panels: all of them are on no string. */
  readonly tooFew: boolean;
}): WiringDrawn {
  const { here, offering, works, foot, surfaces, move, editable, document, fewer } = input;
  const stood = document?.wiring ?? null;
  const flash = useWiringFlash(here && !offering, offering ? null : stood);
  const thing = foot?.kind === 'move' ? foot.thing : null;
  const { strings, cables, dark, parts } = useStringsDrawn(works, foot, input.shades);
  const openBox = foot?.kind === 'box' || foot?.kind === 'remove' ? foot.box : null;
  const goes = foot?.kind === 'remove' ? foot.box : null;
  const boxes = useMemo(
    () =>
      works === null || surfaces === null ? [] : boxesDrawn(works, surfaces, thing, openBox, goes),
    [works, surfaces, thing, openBox, goes],
  );
  const things = useMemo(
    () => (works === null || surfaces === null ? [] : thingsDrawn(works, surfaces, thing, stood)),
    [works, surfaces, thing, stood],
  );
  const cable = foot?.kind === 'cable' && editable ? foot.cable : null;
  const dots = useMemo(
    () => (works === null || cable === null ? [] : cableDotsOf(works, cable)),
    [works, cable],
  );
  const earth = foot?.kind === 'earth';
  const { pits, wires } = useEarthDrawn(works, earth);
  const off = useMemo(() => panelsOff(document, fewer), [document, fewer]);
  const { tooFew } = input;
  const left = works?.read.free ?? NO_PANELS;
  const free = useMemo(() => (tooFew ? panelsIn(document) : left), [tooFew, document, left]);
  const { no, homes: places } = move;
  const homes = useMemo(
    () => homesDrawn(works, surfaces, thing, places),
    [works, surfaces, thing, places],
  );
  // The studio's own place shows alone in blue: a wall in the colour of its sun would hide it.
  const warms =
    (thing?.of === 'box' || thing?.of === 'battery' || thing?.of === 'all') && homes.length === 0;
  const walls = warms ? move.walls : null;
  // An offer is nobody's yet: its earth is only read.
  const hand = offering && earth ? null : handOf(foot, editable);
  return useMemo((): WiringDrawn => {
    // Another step sees the inverters and the batteries that stand.
    if (!here) {
      const stores = things.filter((one) => one.thing.of === 'battery');
      const none = boxes.length + stores.length === 0;
      return none ? NO_WIRING_DRAWN : { ...NO_WIRING_DRAWN, boxes, things: stores };
    }
    return {
      ...{ here, strings, cables, boxes, things, off, free, homes, dots, pits, dark, parts },
      earth: wires,
      look: offering ? 'offer' : 'wiring',
      editable,
      flash: offering ? null : flash,
      walls,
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
    free,
    homes,
    dots,
    pits,
    wires,
    dark,
    parts,
    offering,
    flash,
    walls,
    no,
    hand,
    editable,
  ]);
}

import type { StudioDocument } from './document';
import { lineThrough, type Quad, ringsMeet } from './panel-quads';
import { besideThing, thingBox } from './panel-thing-box';
import type { SetMetres } from './roof-parts';
import { objectSwitchOf, type SiteObject } from './site-objects';
import type { WirePlace } from './wiring';
import { batterySizeOf } from './wiring-battery';
import { type BoxId, cableNamed, isBoxId } from './wiring-ids';
import { type StandSize, standSizeOf } from './wiring-stand-size';

/**
 * An inverter or a battery on a roof or on the ground as a thing in the way: the maker of rows, the
 * checks of a row, the steel, the walkways and the shade read it beside the things of the Objects step. A
 * box on a wall or in a room is in nobody's way.
 */

/** The stand of a box on a roof or on the ground: its underside over the floor. */
export const STAND_M = 0.5;
/** The rain cover over it. */
const COVER_M = 0.1;
/** A person stands before it to read it and to work on it. */
export const BOX_FRONT_M = 1;
/** A row over it leaves room for a person who stands before it. */
const OVER_LEAST_M = 1.8;

/** An inverter, or a battery by what it joins. */
export type StoodThing =
  | { readonly of: 'box'; readonly box: BoxId }
  | { readonly of: 'battery'; readonly joins: BoxId | 'ac' };

/** The one name it has among all things that stand on a roof. */
const nameOfStood = (thing: StoodThing): string =>
  thing.of === 'box' ? thing.box : `battery:${thing.joins}`;

/** The inverter or the battery of such a name; `null` for the name of anything else. */
export function stoodNamed(name: string): StoodThing | null {
  if (isBoxId(name)) return { of: 'box', box: name };
  const named = cableNamed(name);
  return named?.of === 'battery' ? named : null;
}

/** A box that stands, as the readers of things meet it. */
export interface BoxThing {
  /** One name for all things: an inverter's id, `battery:b1`. */
  readonly id: string;
  readonly thing: StoodThing;
  /** The roof it stands on, by id; `null` on the ground. */
  readonly on: string | null;
  /** Its true shape, with the stand under it and the cover over it. */
  readonly body: SiteObject;
  /** The ground it keeps free: its shape, its free space at the sides, and the place before it. */
  readonly kept: Quad;
  /** A raised row may stand over it once its low edge is this far over the floor. */
  readonly overM: number;
}

/** The ground a case takes that looks `faceDeg`, with free ground `frontM` deep before it. */
export function groundOfBox(
  { at, faceDeg }: Pick<WirePlace, 'at' | 'faceDeg'>,
  { wideM, deepM }: Pick<StandSize, 'wideM' | 'deepM'>,
  frontM = 0,
): Quad {
  const [w, back, front] = [wideM / 2, -deepM / 2, deepM / 2 + frontM];
  const sides = [
    [-w, back],
    [w, back],
    [w, front],
    [-w, front],
  ] as const;
  return sides.map(([along, out]) => besideThing({ at, turnDeg: faceDeg }, along, out));
}

/** A thing within this of a wall is in the way of what hangs there. */
const BEFORE_WALL_M = 0.4;
/** The ground that must be free before something that hangs on a wall: none of it lies behind the wall. */
export const groundBeforeWall = (
  place: Pick<WirePlace, 'at' | 'faceDeg'>,
  size: Pick<StandSize, 'wideM'>,
): Quad => groundOfBox(place, { wideM: size.wideM, deepM: 0 }, BEFORE_WALL_M);

/** The top of its cover over the floor it stands on. */
const topOf = ({ highM }: Pick<StandSize, 'highM'>): number => STAND_M + highM + COVER_M;

/** The ground a box on its stand keeps free: its shape, its free space at the sides, and the place before it. */
export const keptGround = (
  place: Pick<WirePlace, 'at' | 'faceDeg'>,
  { wideM, deepM, sideM }: StandSize,
): Quad => groundOfBox(place, { wideM: wideM + 2 * sideM, deepM }, BOX_FRONT_M);

/** A row may stand over a box of this size once its low edge is this far over the floor. */
export const freeOver = (size: StandSize): number =>
  Math.max(OVER_LEAST_M, topOf(size) + size.aboveM);

const own = (metres: number): SetMetres => ({ metres, setBy: 'system' });

function thingOf(thing: StoodThing, place: WirePlace, size: StandSize): BoxThing | null {
  if (place.on !== 'roof' && place.on !== 'ground') return null;
  // One in a small room has walls round it.
  if (place.on === 'ground' && place.room === true) return null;
  const id = nameOfStood(thing);
  const { wideM, deepM, sideM } = size;
  const body: SiteObject = {
    ...{ id, kind: 'other_box', at: place.at, turnDeg: place.faceDeg },
    ...{ width: own(wideM), depth: own(deepM), height: own(topOf(size)), keepClear: own(sideM) },
    ...(place.on === 'roof' ? { on: place.roof } : {}),
  };
  const on = place.on === 'roof' ? place.roof : null;
  return { id, thing, on, body, kept: keptGround(place, size), overM: freeOver(size) };
}

/** The inverters and the batteries of a design that stand on a roof or on the ground. */
export function boxThingsOf({ wiring }: Pick<StudioDocument, 'wiring'>): readonly BoxThing[] {
  if (wiring === undefined) return [];
  const specs = new Map(wiring.models.map(({ id, spec }) => [id, spec]));
  const boxes = wiring.boxes.flatMap(({ id, model, place }) => {
    const spec = specs.get(model);
    if (spec === undefined) return [];
    return thingOf({ of: 'box', box: id }, place, standSizeOf(spec)) ?? [];
  });
  const batteries = (wiring.batteries ?? []).flatMap((battery) => {
    const joins = battery.joins === 'ac' ? battery.joins : battery.joins.box;
    return thingOf({ of: 'battery', joins }, battery.place, batterySizeOf(battery)) ?? [];
  });
  return [...boxes, ...batteries];
}

/**
 * Whether two states of a design are one to what reads of its wiring only the inverters that stand in
 * the way: the shade and the steel are then not made again for a string that changed, for a line of the
 * BOM or for a loss of the year, which none of them reads.
 */
export function sameBesideWiring(
  a: StudioDocument,
  b: StudioDocument,
  but: readonly (keyof StudioDocument)[] = [],
): boolean {
  if (a === b) return true;
  const left = new Set<keyof StudioDocument>(['wiring', 'bom', 'energy', ...but]);
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof StudioDocument>;
  if ([...keys].some((key) => !left.has(key) && a[key] !== b[key])) return false;
  return a.wiring === b.wiring || JSON.stringify(boxThingsOf(a)) === JSON.stringify(boxThingsOf(b));
}

/** The ones on one roof. */
export const boxThingsOn = (
  document: Pick<StudioDocument, 'wiring'>,
  roof: string,
): readonly BoxThing[] => boxThingsOf(document).filter(({ on }) => on === roof);

/** Something that a person put over an inverter or a battery, or one of them put under it. */
export type OnBox =
  | { readonly thing: StoodThing; readonly what: 'thing'; readonly id: string }
  /** `nth`: its place in the design's list of walkways, from 0. */
  | { readonly thing: StoodThing; readonly what: 'walkway'; readonly nth: number };

/** The walkways that cross a ring, by their place in the design's list; `ringBy` is that ring wider by so many metres. */
export const walksThrough = (
  { steel }: Pick<StudioDocument, 'steel'>,
  ringBy: (metres: number) => Quad,
): readonly number[] =>
  (steel?.walks ?? []).flatMap(({ line, widthM }, nth) => {
    const ring = ringBy(widthM.metres / 2);
    const through = line.some((at, i) => {
      const next = line[i + 1];
      return next !== undefined && lineThrough(ring, at, next);
    });
    return through ? [nth] : [];
  });

/** Whether a walkway goes through a box, or through the place before it. */
export const onWalkway = (
  document: StudioDocument,
  place: Pick<WirePlace, 'at' | 'faceDeg'>,
  { wideM, deepM }: Pick<StandSize, 'wideM' | 'deepM'>,
): boolean => {
  const ringBy = (by: number) =>
    groundOfBox(place, { wideM: wideM + 2 * by, deepM: deepM + 2 * by }, BOX_FRONT_M);
  return walksThrough(document, ringBy).length > 0;
};

/**
 * The things and the walkways that stand on an inverter. A panel on one is a fault of its row
 * (`panelFaultsOf`, `box`).
 */
export function onBoxesOf(document: StudioDocument): readonly OnBox[] {
  const { wiring } = document;
  if (wiring === undefined) return [];
  const things = (document.objects ?? []).filter((each) => objectSwitchOf(each, 'blocksPanels'));
  // What stands before the wall one hangs on: on the ground or on a lower roof, never on the wall's own.
  const beforeWalls = wiring.boxes.flatMap(({ id, place, model }): readonly OnBox[] => {
    const spec = wiring.models.find((each) => each.id === model)?.spec;
    if (place.on !== 'wall' || spec === undefined) return [];
    const before = groundBeforeWall(place, standSizeOf(spec));
    return things
      .filter((each) => each.on !== place.roof && ringsMeet(before, thingBox(each, 0)))
      .map((each): OnBox => ({ thing: { of: 'box', box: id }, what: 'thing', id: each.id }));
  });
  const onFloors = boxThingsOf(document).flatMap(({ thing, on, body }): readonly OnBox[] => {
    const ring = thingBox(body, 0);
    const mine = things.filter(
      (each) => (each.on ?? null) === on && ringsMeet(ring, thingBox(each, 0)),
    );
    const walks = walksThrough(document, (metres) => thingBox(body, metres))
      .filter((nth) => document.steel?.walks[nth]?.on === on)
      .map((nth): OnBox => ({ thing, what: 'walkway', nth }));
    return [...mine.map((each): OnBox => ({ thing, what: 'thing', id: each.id })), ...walks];
  });
  return [...onFloors, ...beforeWalls];
}

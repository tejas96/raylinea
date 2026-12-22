import type { StudioDocument } from './document';
import { lineThrough, type Quad, ringsMeet } from './panel-quads';
import { besideThing, thingBox } from './panel-thing-box';
import type { SetMetres } from './roof-parts';
import { objectSwitchOf, type SiteObject } from './site-objects';
import type { StudioWiring, WiredBox, WirePlace } from './wiring';
import type { BoxId } from './wiring-ids';
import { type StandSize, standSizeOf } from './wiring-stand-size';

/**
 * An inverter on a roof or on the ground as a thing in the way (`T-M05-006`): the maker of rows, the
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

/** A box that stands, as the readers of things meet it. */
export interface BoxThing {
  readonly id: BoxId;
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

const own = (metres: number): SetMetres => ({ metres, setBy: 'system' });

function thingOf({ id, place }: WiredBox, wiring: Pick<StudioWiring, 'models'>, model: string) {
  if (place.on !== 'roof' && place.on !== 'ground') return null;
  // One in a small room has walls round it.
  if (place.on === 'ground' && place.room === true) return null;
  const spec = wiring.models.find((each) => each.id === model)?.spec;
  if (spec === undefined) return null;
  const { wideM, highM, deepM, sideM, aboveM } = standSizeOf(spec);
  const topM = STAND_M + highM + COVER_M;
  const body: SiteObject = {
    ...{ id, kind: 'other_box', at: place.at, turnDeg: place.faceDeg },
    ...{ width: own(wideM), depth: own(deepM), height: own(topM), keepClear: own(sideM) },
    ...(place.on === 'roof' ? { on: place.roof } : {}),
  };
  const kept = groundOfBox(place, { wideM: wideM + 2 * sideM, deepM }, BOX_FRONT_M);
  const overM = Math.max(OVER_LEAST_M, topM + aboveM);
  return { id, on: place.on === 'roof' ? place.roof : null, body, kept, overM };
}

/** The inverters of a design that stand on a roof or on the ground. */
export function boxThingsOf({ wiring }: Pick<StudioDocument, 'wiring'>): readonly BoxThing[] {
  if (wiring === undefined) return [];
  return wiring.boxes.flatMap((box) => thingOf(box, wiring, box.model) ?? []);
}

/**
 * Whether two states of a design are one to what reads of its wiring only the inverters that stand in
 * the way: the shade and the steel are then not made again for a string that changed.
 */
export function sameBesideWiring(
  a: StudioDocument,
  b: StudioDocument,
  but: readonly (keyof StudioDocument)[] = [],
): boolean {
  if (a === b) return true;
  const left = new Set<keyof StudioDocument>(['wiring', ...but]);
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof StudioDocument>;
  if ([...keys].some((key) => !left.has(key) && a[key] !== b[key])) return false;
  return a.wiring === b.wiring || JSON.stringify(boxThingsOf(a)) === JSON.stringify(boxThingsOf(b));
}

/** The ones on one roof. */
export const boxThingsOn = (
  document: Pick<StudioDocument, 'wiring'>,
  roof: string,
): readonly BoxThing[] => boxThingsOf(document).filter(({ on }) => on === roof);

/** Something that a person put over an inverter, or an inverter put under it. */
export type OnBox =
  | { readonly box: BoxId; readonly what: 'thing'; readonly id: string }
  /** `nth`: its place in the design's list of walkways, from 0. */
  | { readonly box: BoxId; readonly what: 'walkway'; readonly nth: number };

/**
 * The things and the walkways that stand on an inverter. A panel on one is a fault of its row
 * (`panelFaultsOf`, `box`).
 */
export function onBoxesOf(document: StudioDocument): readonly OnBox[] {
  const boxes = boxThingsOf(document);
  if (boxes.length === 0) return [];
  const things = (document.objects ?? []).filter((each) => objectSwitchOf(each, 'blocksPanels'));
  return boxes.flatMap(({ id, on, body }): readonly OnBox[] => {
    const ring = thingBox(body, 0);
    const mine = things.filter(
      (each) => (each.on ?? null) === on && ringsMeet(ring, thingBox(each, 0)),
    );
    const walks = (document.steel?.walks ?? []).flatMap((walk, nth): readonly OnBox[] => {
      const over =
        walk.on === on &&
        walk.line.some((at, i) => {
          const next = walk.line[i + 1];
          return (
            next !== undefined && lineThrough(thingBox(body, walk.widthM.metres / 2), at, next)
          );
        });
      return over ? [{ box: id, what: 'walkway', nth }] : [];
    });
    return [...mine.map((each): OnBox => ({ box: id, what: 'thing', id: each.id })), ...walks];
  });
}

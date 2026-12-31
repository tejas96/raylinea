import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { thingStepped } from './object-places';
import { NO_SHIFT, roofShiftOn } from './picture-places';
import { pointInside } from './roof-shape';
import type { FoundObject, ObjectKind } from './site-objects';

/**
 * How a design remembers a thing the finder found: by its kind and its place on the map. The place is
 * the map's own, counted from the pin, so a line-up never changes a key and a fixed pin does.
 */

/** How much of a kind's name a found thing's key keeps. */
const KEY_KIND_CHARS = 6;
const HALVES = 2;
const CENTIMETRES = 100;

/** A length to the nearest `parts` of a metre. */
const toNearest = (metres: number, parts: number) => Math.round(metres * parts) / parts;
const keyOf = (kind: string, { east, north }: GroundPoint, parts: number) =>
  `${kind}:${toNearest(east, parts)}:${toNearest(north, parts)}`;

/**
 * A found thing's key: the start of its kind and its place to half a metre — the same on every
 * read of the same data by the same measure, and at most `OBJECT_FOUND_KEY_MAX` long anywhere within the
 * site's reach.
 */
export const foundKeyOf = (kind: ObjectKind, at: GroundPoint): string =>
  keyOf(kind.slice(0, KEY_KIND_CHARS), at, HALVES);

/** What a key says: the start of the kind, and the place on the map; `null` for no key of ours. */
function foundKeyRead(key: string): { readonly kind: string; readonly at: GroundPoint } | null {
  const [kind, east, north] = key.split(':');
  const at = { east: Number(east), north: Number(north) };
  const known = kind !== undefined && Number.isFinite(at.east) && Number.isFinite(at.north);
  return known ? { kind, at } : null;
}

const within = (a: GroundPoint, b: GroundPoint, metres: number) =>
  Math.abs(a.east - b.east) <= metres && Math.abs(a.north - b.north) <= metres;

/** A thing not moved by hand lies this near its key: half of half a metre, and a centimetre for each fixed pin. */
const KEY_REACH_M = 0.3;

/** Whether a spot of the map is the one a key names: the thing stands where the finder found it. */
function standsAtKey(key: string, onMap: GroundPoint): boolean {
  const read = foundKeyRead(key);
  return read !== null && within(read.at, onMap, KEY_REACH_M);
}

/**
 * A key counted from a pin moved by `shift`, as true metres on the map: to the centimetre, so a pin
 * fixed again and again never takes a key off the thing it names.
 */
export function foundKeyMoved(key: string, shift: GroundPoint): string {
  const read = foundKeyRead(key);
  if (read === null) return key;
  const at = { east: read.at.east - shift.east, north: read.at.north - shift.north };
  return keyOf(read.kind, at, CENTIMETRES);
}

/** Two keys of one kind this near name one thing: each was a place to half a metre, one counted from another pin. */
const SAME_FIND_M = 0.75;

/**
 * A key kept while the studio counted metres north on a round Earth lies up to so much of its way north
 * or south further from the pin than the find it names.
 */
const ROUND_EARTH_SHARE = 0.0067;

/** Whether a kept key's place is the one of a find, `metres` and the old measure apart at most. */
function namesPlace(kept: GroundPoint, find: GroundPoint, metres: number): boolean {
  const further = (kept.north - find.north) * (find.north < 0 ? -1 : 1);
  return (
    Math.abs(kept.east - find.east) <= metres &&
    further >= -metres &&
    further <= metres + Math.abs(find.north) * ROUND_EARTH_SHARE
  );
}

/**
 * The finds not answered yet, by the keys of those added or removed. A key counted from an earlier pin
 * or by the old measure may lie beside its find: it answers the find next to it, unless it is another
 * find's own key.
 */
export function findsLeft(
  finds: readonly FoundObject[],
  answered: readonly string[],
): readonly FoundObject[] {
  const own = new Set(finds.map(({ key }) => key));
  const exact = new Set(answered);
  const beside = answered.flatMap((key) => (own.has(key) ? [] : (foundKeyRead(key) ?? [])));
  return finds.filter((find) => {
    if (exact.has(find.key)) return false;
    const read = foundKeyRead(find.key);
    return !beside.some(
      ({ kind, at }) => read !== null && kind === read.kind && namesPlace(at, read.at, SAME_FIND_M),
    );
  });
}

/**
 * The found things after the map was lined up again, moved `from` one line-up `to` another: each goes
 * with the map it was found on. One a person has moved since stays where they put it, and so does one
 * whose new place is off the roof it stands on. A lift alone moves nothing.
 */
export function foundThingsLinedUp(
  document: StudioDocument,
  from: GroundPoint,
  to: GroundPoint,
): StudioDocument {
  const step = { east: to.east - from.east, north: to.north - from.north };
  if (step.east === 0 && step.north === 0) return document;
  let moved = false;
  const objects = document.objects?.map((object) => {
    if (object.found === undefined) return object;
    const roof = document.roofs.find(({ id }) => id === object.on);
    // Its place on the map: off the roof's place on this picture, and off the line-up it stood by.
    const lean = roof === undefined ? NO_SHIFT : roofShiftOn(document, roof, 'straight_down');
    const onMap = {
      east: object.at.east + lean.east - from.east,
      north: object.at.north + lean.north - from.north,
    };
    const next = thingStepped(object, step);
    if (!standsAtKey(object.found, onMap)) return object;
    if (roof !== undefined && !pointInside(next.at, roof.corners)) return object;
    moved = true;
    return next;
  });
  return moved && objects !== undefined ? { ...document, objects } : document;
}

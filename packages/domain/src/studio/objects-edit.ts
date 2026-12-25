import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { SetMetres } from './roof-parts';
import { pointInside } from './roof-shape';
import {
  OBJECT_HEIGHT_MAX_M,
  OBJECT_HEIGHT_MIN_M,
  OBJECT_KEEP_CLEAR_MAX_M,
  OBJECT_KIND_FACTS,
  OBJECT_SIZE_MAX_M,
  OBJECT_SIZE_MIN_M,
  OBJECTS_MAX,
  OBJECTS_SETTLED_MAX,
  type ObjectKind,
  type ObjectShape,
  type ObjectSwitch,
  objectDepthShare,
  objectFactsOf,
  objectKindOf,
  objectKindShape,
  objectShapeOf,
  objectTypesOf,
  type SiteObject,
} from './site-objects';

/**
 * The Objects step's changes to the design document: each takes the document and
 * gives the next, so one change is one Undo step. A thing a person places takes its kind's usual
 * size (`assumed`); a found thing takes the scan's (`derived`); a size a person sets is theirs
 * (`estimated`).
 */

/** The things of a design: none on a design from before the Objects step. */
export const objectsOf = (document: StudioDocument): readonly SiteObject[] =>
  document.objects ?? [];

/** Where a thing stands: a ground point and the roof under it, if any. */
export interface ObjectPlace {
  readonly at: GroundPoint;
  /** The roof it stands on, by id; `null` on the ground. */
  readonly on: string | null;
}

const kindSize = (metres: number): SetMetres => ({ metres, setBy: 'system', tier: 'assumed' });

/** A new thing of a kind at a place, at the kind's usual size. */
export function objectOfKind(
  id: string,
  kind: ObjectKind,
  { at, on }: ObjectPlace,
  turnDeg = 0,
): SiteObject {
  const { size } = OBJECT_KIND_FACTS[kind];
  return {
    id,
    kind,
    at,
    turnDeg,
    ...(on === null ? {} : { on }),
    width: kindSize(size.width),
    depth: kindSize(size.depth),
    height: kindSize(size.height),
  };
}

function withObjects(document: StudioDocument, objects: readonly SiteObject[]): StudioDocument {
  return { ...document, objects };
}

/** The design with more things, or `null` when they would pass the cap (`OBJECTS_MAX`). */
export function objectsAdded(
  document: StudioDocument,
  added: readonly SiteObject[],
): StudioDocument | null {
  const objects = objectsOf(document);
  if (objects.length + added.length > OBJECTS_MAX) return null;
  return withObjects(document, [...objects, ...added]);
}

/** The design with one thing changed; the same design when no thing has that id. */
export function objectChanged(
  document: StudioDocument,
  id: string,
  change: (object: SiteObject) => SiteObject,
): StudioDocument {
  const objects = objectsOf(document);
  if (!objects.some((object) => object.id === id)) return document;
  return withObjects(
    document,
    objects.map((object) => (object.id === id ? change(object) : object)),
  );
}

/** The design without these things. */
export function objectsRemoved(document: StudioDocument, ids: readonly string[]): StudioDocument {
  const gone = new Set(ids);
  return withObjects(
    document,
    objectsOf(document).filter((object) => !gone.has(object.id)),
  );
}

/** The design without a thing a person took away: a found one never comes back when the scan is read again. */
export function objectTaken(document: StudioDocument, id: string): StudioDocument {
  const found = objectsOf(document).find((object) => object.id === id)?.found;
  const without = objectsRemoved(document, [id]);
  return found === undefined ? without : objectsSettled(without, [found]);
}

/** A thing moved to a new place, on the roof under it or on the ground. */
export function objectMoved(
  document: StudioDocument,
  id: string,
  { at, on }: ObjectPlace,
): StudioDocument {
  return objectChanged(document, id, ({ on: _was, ...object }) => ({
    ...object,
    at,
    ...(on === null ? {} : { on }),
  }));
}

/** A thing turned, in degrees clockwise from north, kept in (-180, 180]. */
export function objectTurned(
  document: StudioDocument,
  id: string,
  turnDeg: number,
): StudioDocument {
  const kept = ((((turnDeg + 180) % 360) + 360) % 360) - 180;
  return objectChanged(document, id, (object) => ({
    ...object,
    turnDeg: kept === -180 ? 180 : kept,
  }));
}

/** The numbers a person sets on a thing. */
export type ObjectNumber = 'width' | 'depth' | 'height' | 'keepClear';

const ENDS: Readonly<Record<ObjectNumber, readonly [number, number]>> = {
  width: [OBJECT_SIZE_MIN_M, OBJECT_SIZE_MAX_M],
  depth: [OBJECT_SIZE_MIN_M, OBJECT_SIZE_MAX_M],
  height: [OBJECT_HEIGHT_MIN_M, OBJECT_HEIGHT_MAX_M],
  keepClear: [0, OBJECT_KEEP_CLEAR_MAX_M],
};

/** A number's ends: what the wire takes. */
export const objectNumberEnds = (number: ObjectNumber): readonly [number, number] => ENDS[number];

/**
 * A number a person set, held to its ends and theirs (`estimated`). A round thing has one width:
 * its depth follows it.
 */
export function objectSized(
  document: StudioDocument,
  id: string,
  number: ObjectNumber,
  metres: number,
): StudioDocument {
  const set: SetMetres = { metres: within(number, metres), setBy: 'person' };
  return objectChanged(document, id, (object) =>
    number === 'width' ? acrossSet(object, set) : { ...object, [number]: set },
  );
}

const within = (number: ObjectNumber, metres: number): number =>
  Math.min(ENDS[number][1], Math.max(ENDS[number][0], metres));

/** The thing at this width; a round thing has one width, so its depth follows it. */
export function acrossSet(object: SiteObject, width: SetMetres): SiteObject {
  const share = objectDepthShare(object);
  if (share === null) return { ...object, width };
  return { ...object, width, depth: { ...width, metres: within('depth', width.metres * share) } };
}

/**
 * The thing as another of its types (the sheet's Stands on): its model changes where it stands. A
 * size still the kind's own takes the new type's; a size a person set or the scan measured stays.
 * The same design when it is that type already, or the kind is not one of its types.
 */
export function objectTyped(
  document: StudioDocument,
  id: string,
  kind: ObjectKind,
): StudioDocument {
  const thing = objectsOf(document).find((object) => object.id === id);
  const was = thing === undefined ? null : objectKindOf(thing.kind);
  if (was === null || was === kind || objectTypesOf(was)?.includes(kind) !== true) return document;
  const { size } = OBJECT_KIND_FACTS[kind];
  const own = (set: SetMetres, metres: number): SetMetres =>
    set.setBy === 'system' && set.tier === 'assumed' ? { ...set, metres } : set;
  return objectChanged(document, id, (object) => ({
    ...object,
    kind,
    width: own(object.width, size.width),
    depth: own(object.depth, size.depth),
    height: own(object.height, size.height),
  }));
}

/** A number handed back to the system: the kind's value, or the scan's for a found thing. */
export function objectNumberReset(
  document: StudioDocument,
  id: string,
  number: ObjectNumber,
  systemValue: SetMetres | null,
): StudioDocument {
  return objectChanged(document, id, (object) => {
    if (number === 'keepClear') {
      const { keepClear: _set, ...rest } = object;
      return rest;
    }
    const facts = objectFactsOf(object);
    const value = systemValue ?? kindSize(facts.size[number]);
    return number === 'width' ? acrossSet(object, value) : { ...object, [number]: value };
  });
}

/** A switch a person set: kept with who set it. */
export function objectSwitched(
  document: StudioDocument,
  id: string,
  name: ObjectSwitch,
  on: boolean,
): StudioDocument {
  return objectChanged(document, id, (object) => ({ ...object, [name]: { on, setBy: 'person' } }));
}

/**
 * A thing's shape in plan as a person sets it (the POC's Shape): its kind's own leaves no field
 * behind; a thing made round keeps one width across. The same design when the shape is already so.
 */
export function objectShaped(
  document: StudioDocument,
  id: string,
  shape: ObjectShape,
): StudioDocument {
  const thing = objectsOf(document).find((object) => object.id === id);
  if (thing === undefined || objectShapeOf(thing) === shape) return document;
  return objectChanged(document, id, ({ shape: _was, ...object }) => {
    const own = objectKindShape(objectKindOf(object.kind));
    const next = shape === own ? object : { ...object, shape };
    return shape === 'round' ? acrossSet(next, next.width) : next;
  });
}

/** A thing locked by a person, or freed: a free thing carries no `locked` at all. */
export function objectLocked(
  document: StudioDocument,
  id: string,
  locked: boolean,
): StudioDocument {
  return objectChanged(document, id, ({ locked: _was, ...object }) =>
    locked ? { ...object, locked: true } : object,
  );
}

/** The found things a person answered, by the finder's key, each once, newest kept past the cap. */
export function objectsSettled(document: StudioDocument, keys: readonly string[]): StudioDocument {
  const settled = [...new Set([...(document.objectsSettled ?? []), ...keys])];
  return { ...document, objectsSettled: settled.slice(-OBJECTS_SETTLED_MAX) };
}

/** How far a number's slider runs either way from its value; past it, the value is typed. */
const SLIDE_SHARE = 0.5;
/** A slider's ends at the least: a gap from nothing, a size from a hand's width. */
const SLIDE_LEAST: Readonly<Record<ObjectNumber, readonly [number, number]>> = {
  width: [OBJECT_SIZE_MIN_M, 2],
  depth: [OBJECT_SIZE_MIN_M, 2],
  height: [OBJECT_HEIGHT_MIN_M, 3],
  keepClear: [0, 2],
};

/** A number's slider ends round its value, inside what the wire takes. */
export function objectSlideEnds(number: ObjectNumber, metres: number): readonly [number, number] {
  const [low, high] = ENDS[number];
  const [leastLow, leastHigh] = SLIDE_LEAST[number];
  return [
    Math.max(low, Math.min(leastLow, metres * (1 - SLIDE_SHARE))),
    Math.min(high, Math.max(leastHigh, metres * (1 + SLIDE_SHARE))),
  ];
}

/**
 * A copy seated where it lands: on the roof whose outline holds it — its first roof
 * when that still does — else on the ground, so it never floats past a roof's edge.
 */
export function objectReseated(document: StudioDocument, object: SiteObject): SiteObject {
  const holds = (corners: readonly GroundPoint[]) => pointInside(object.at, corners);
  const first = document.roofs.find((roof) => roof.id === object.on);
  if (first !== undefined && holds(first.corners)) return object;
  const under = [...document.roofs].reverse().find((roof) => holds(roof.corners));
  const { on: _was, ...rest } = object;
  return under === undefined ? rest : { ...rest, on: under.id };
}

import {
  type FoundObject,
  findsLeft,
  type GroundPoint,
  type Guide,
  OBJECT_KIND_FACTS,
  type ObjectBox,
  type ObjectKind,
  type ObjectNumber,
  type ObjectPick,
  objectDepthShare,
  objectFactsOf,
  objectKeepClearOf,
  objectKindOf,
  objectOfKind,
  objectOverRoof,
  objectShapeOf,
  objectSlideEnds,
  objectSwitchOf,
  objectsOf,
  objectTurnable,
  objectTypesOf,
  type Read,
  type SetMetres,
  type SiteObject,
  type StudioDocument,
} from '@raylinea/domain';
import { aKey } from '../client/creation-key';
import type { ObjectPicked } from './objects-screen-view';

/**
 * The Objects step's pure builders: what the 3D view draws, what is picked, what the
 * foot says, and what a tap meets. `use-objects-step.ts` calls them each render.
 */

/**
 * What the finder knows of the site: still reading, `empty` with no height data here, or what it
 * found. A failed site read waits as `loading`: the site data's own note says why.
 */
export type FoundRead = Exclude<Read<readonly FoundObject[]>, { readonly kind: 'failed' }>;

/**
 * A number held on its slider, before it is kept: a size in metres, or the turn in degrees; or a
 * handle on the map held, its width and depth and how far it moved the thing's middle.
 */
export type HeldNumber =
  | { readonly number: ObjectNumber; readonly metres: number }
  | { readonly number: 'turn'; readonly degrees: number }
  | {
      readonly number: 'size';
      readonly width: number;
      readonly depth: number;
      readonly moved: GroundPoint;
    };

/** A size a handle or a slider holds, else the one given. */
export function heldSize(held: HeldNumber | null, number: ObjectNumber, metres: number): number {
  if (held === null) return metres;
  if (held.number === 'size') {
    if (number === 'width') return held.width;
    if (number === 'depth') return held.depth;
    return metres;
  }
  return held.number === number && 'metres' in held ? held.metres : metres;
}

/** A thing's depth at a width in hand: a round thing's follows it, any other's is its own. */
export function depthOf(object: SiteObject, widthM: number): number {
  const share = objectDepthShare(object);
  return share === null || widthM === object.width.metres ? object.depth.metres : widthM * share;
}

/**
 * Where the copy waiting for a tap stands, and the walls and edges it is pulled flush to; for a
 * neighbour over a scan building, that building's block.
 */
export type HoverSpot = GroundPoint & {
  readonly roof: number | null;
  readonly up: number;
  readonly guides: readonly Guide[];
  readonly block?: FoundObject;
};

/** Where a drag has the thing it holds, on screen, where on it the pointer holds it, and its box. */
export type DragSpot = HoverSpot & {
  readonly id: string;
  readonly grip: GroundPoint;
  readonly box: Omit<ObjectBox, 'at'>;
  /** It has stood anywhere but where it was taken hold of: only then is a release a change. */
  readonly moved: boolean;
};

/** A copy lands beside the thing, this far past its width. */
export const COPY_GAP_M = 0.3;

export const turned = (east: number, north: number, turnDeg: number): GroundPoint => {
  const rad = (-turnDeg * Math.PI) / 180;
  return {
    east: east * Math.cos(rad) - north * Math.sin(rad),
    north: east * Math.sin(rad) + north * Math.cos(rad),
  };
};

/** The found things still offered: not added, not removed. */
export function offeredOf(
  document: StudioDocument | null,
  found: FoundRead,
): readonly FoundObject[] {
  if (document === null || found.kind !== 'ready') return [];
  return findsLeft(found.value, [
    ...(document.objectsSettled ?? []),
    ...objectsOf(document).flatMap((object) => (object.found === undefined ? [] : [object.found])),
  ]);
}

export const derived = (metres: number): SetMetres => ({
  metres,
  setBy: 'system',
  tier: 'derived',
});

/** A found thing made real, at its true size from the scan. */
export function objectOfFound(thing: FoundObject, kind: ObjectKind = thing.kind): SiteObject {
  const base = objectOfKind(aKey(), kind, { at: thing.at, on: thing.roof });
  return {
    ...base,
    width: derived(thing.width),
    depth: derived(thing.depth),
    height: derived(thing.height),
    found: thing.key,
    ...(thing.outline === null ? {} : { outline: thing.outline }),
  };
}

/** A found thing's outline on the plan: the scan's, or its box, anticlockwise from above. */
export function outlineOfFound(thing: FoundObject): readonly GroundPoint[] {
  if (thing.outline !== null) return thing.outline;
  const w = thing.width / 2;
  const d = thing.depth / 2;
  const { east, north } = thing.at;
  return [
    { east: east - w, north: north - d },
    { east: east + w, north: north - d },
    { east: east + w, north: north + d },
    { east: east - w, north: north + d },
  ];
}

export function pickedOf(
  pick: ObjectPick | null,
  objects: readonly SiteObject[],
  offered: readonly FoundObject[],
  held: HeldNumber | null,
  roofs: StudioDocument['roofs'],
): ObjectPicked | null {
  if (pick === null) return null;
  if (pick.kind === 'found') {
    const thing = offered.find((t) => t.key === pick.key);
    if (thing === undefined) return null;
    const facts = OBJECT_KIND_FACTS[thing.kind];
    return {
      id: `found:${thing.key}`,
      kind: thing.kind,
      found: true,
      canMove: false,
      locked: false,
      shape: null,
      round: objectDepthShare(thing) !== null,
      overRoof: false,
      width: derived(thing.width),
      depth: derived(thing.depth),
      height: derived(thing.height),
      keepClear: { metres: facts.keepClearM, setBy: 'system' },
      turnDeg: 0,
      turnable: false,
      types: null,
      castsShadow: facts.castsShadow,
      blocksPanels: facts.blocksPanels,
      roofPart: facts.inRoofStep === true,
      ends: endsOf(thing.width, thing.depth, thing.height, facts.keepClearM),
    };
  }
  const object = objects.find((o) => o.id === pick.id);
  if (object === undefined) return null;
  const sized = (number: ObjectNumber, set: SetMetres): SetMetres => {
    const metres = heldSize(held, number, set.metres);
    return metres === set.metres && held?.number !== number ? set : { metres, setBy: 'person' };
  };
  const kind = objectKindOf(object.kind);
  const width = sized('width', object.width);
  const roof = roofs.find(({ id }) => id === object.on)?.corners;
  const deep = heldSize(held, 'depth', depthOf(object, width.metres));
  return {
    id: object.id,
    kind,
    found: false,
    canMove: objectFactsOf(object).canMove && object.locked !== true,
    locked: object.locked === true,
    shape: object.outline === undefined ? objectShapeOf(object) : null,
    round: objectDepthShare(object) !== null,
    overRoof:
      roof !== undefined && objectOverRoof({ kind, width: width.metres, depth: deep }, roof),
    width,
    depth: sized('depth', object.depth),
    height: sized('height', object.height),
    keepClear: sized(
      'keepClear',
      object.keepClear ?? { metres: objectKeepClearOf(object), setBy: 'system' },
    ),
    turnDeg: held?.number === 'turn' ? held.degrees : object.turnDeg,
    turnable: objectTurnable(object),
    types: objectTypesOf(objectKindOf(object.kind)),
    castsShadow: objectSwitchOf(object, 'castsShadow'),
    blocksPanels: objectSwitchOf(object, 'blocksPanels'),
    roofPart: false,
    ends: endsOf(
      object.width.metres,
      object.depth.metres,
      object.height.metres,
      objectKeepClearOf(object),
    ),
  };
}

/** Each number's slider ends round its value now. */
const endsOf = (width: number, depth: number, height: number, keepClear: number) => ({
  width: objectSlideEnds('width', width),
  depth: objectSlideEnds('depth', depth),
  height: objectSlideEnds('height', height),
  keepClear: objectSlideEnds('keepClear', keepClear),
});

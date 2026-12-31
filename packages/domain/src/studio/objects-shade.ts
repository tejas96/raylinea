import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { ObjectShadeBox } from './object-kind-facts';
import { objectsOf } from './objects-edit';
import { objectFootAt } from './objects-spot';
import { ROD_OPACITY, rodRing } from './panel-rods';
import type { RoofScene, ScenePrism } from './roof-scene';
import type { RoofCut } from './site-map-cut';
import { castsFromModel, objectFactsOf, objectSwitchOf, type SiteObject } from './site-objects';
import { boxThingsOf } from './wiring-things';

/**
 * What the things add to the one shade model (review fix): a thing added by hand casts
 * from its hidden shade shapes, as solids beside the roofs; a found crown does the same, the scan's
 * shade cut at its place; any other found thing keeps the scan's own shade and casts nothing of its
 * own, so nothing is counted twice; a found thing with Casts shadow off cuts the scan's shade at its
 * place. A shape that lets some of the sun through — a tree's crown, a
 * fence, a lattice mast — casts with its opacity, so the spots behind it keep what it lets through.
 */
/**
 * How far past a found thing's footprint the scan's shade is cut, when it is turned to cast none or
 * casts from its model:
 * its crown or its edge as the map spreads it, and no further, so a wall beside it still shades.
 */
const THING_CUT_MARGIN_M = 1;

/** Not a roof of the design: a thing's solid is never read as a roof's own part. */
export const OBJECT_PRISM_ROOF = -1;

const turned = (object: SiteObject, east: number, north: number): GroundPoint => {
  const rad = (-object.turnDeg * Math.PI) / 180;
  return {
    east: object.at.east + east * Math.cos(rad) - north * Math.sin(rad),
    north: object.at.north + east * Math.sin(rad) + north * Math.cos(rad),
  };
};

/** The thing's footprint corners, its keep-clear gap left out. */
function footprintOf(object: SiteObject): GroundPoint[] {
  if (object.outline !== undefined) return [...object.outline];
  const w = object.width.metres / 2;
  const d = object.depth.metres / 2;
  return [
    turned(object, -w, -d),
    turned(object, w, -d),
    turned(object, w, d),
    turned(object, -w, d),
  ];
}

/** A round shade slice's corners: enough that its edge strays under a grid cell from the true round. */
const ROUND_CORNERS = 16;

/** A shade box's outline, as fractions: its four corners, or the round it holds. */
function outlineOf(box: ObjectShadeBox): readonly (readonly [number, number])[] {
  const [e0, n0] = box.from;
  const [e1, n1] = box.to;
  if (box.round !== true) {
    return [
      [e0, n0],
      [e1, n0],
      [e1, n1],
      [e0, n1],
    ];
  }
  const [e, n, re, rn] = [(e0 + e1) / 2, (n0 + n1) / 2, (e1 - e0) / 2, (n1 - n0) / 2];
  return Array.from({ length: ROUND_CORNERS }, (_, i) => {
    const turn = (2 * Math.PI * i) / ROUND_CORNERS;
    return [e + re * Math.cos(turn), n + rn * Math.sin(turn)] as const;
  });
}

/**
 * The ground a thing stands solid on, as its corners: the box round the shapes that cast its shade, sized
 * and turned as it is — a lightning arrestor's mast, not the box its model fills — or its own footprint for a
 * thing the scan found.
 */
export function objectSolidGround(object: SiteObject): readonly GroundPoint[] {
  const solid = objectFactsOf(object).shade.filter((box) => box.opacity > 0);
  if (object.outline !== undefined || !castsFromModel(object) || solid.length === 0)
    return footprintOf(object);
  const across = solid.flatMap((box) => [box.from[0], box.to[0]]);
  const deep = solid.flatMap((box) => [box.from[1], box.to[1]]);
  const whole: ObjectShadeBox = {
    from: [Math.min(...across), Math.min(...deep), 0],
    to: [Math.max(...across), Math.max(...deep), 1],
    opacity: 1,
  };
  return outlineOf(whole).map(([e, n]) =>
    turned(object, e * object.width.metres, n * object.depth.metres),
  );
}

/** Where the scan is cut for a found thing: a crown's round, else its outline or box. */
function cutOutlineOf(object: SiteObject): GroundPoint[] {
  if (object.outline !== undefined || !castsFromModel(object)) return footprintOf(object);
  const round: ObjectShadeBox = {
    from: [-0.5, -0.5, 0],
    to: [0.5, 0.5, 1],
    opacity: 1,
    round: true,
  };
  return outlineOf(round).map(([e, n]) =>
    turned(object, e * object.width.metres, n * object.depth.metres),
  );
}

/** A hand-added thing's solids: each shade shape, sized and turned as the thing is, its opacity kept. */
function castersOf(object: SiteObject, footM: number): ScenePrism[] {
  const { width, depth, height } = object;
  return objectFactsOf(object)
    .shade.filter((box) => box.opacity > 0)
    .map((box) => {
      const [, , u0] = box.from;
      const [, , u1] = box.to;
      const at = ([e, n]: readonly [number, number]) =>
        turned(object, e * width.metres, n * depth.metres);
      return {
        roof: OBJECT_PRISM_ROOF,
        part: 'body' as const,
        outer: outlineOf(box).map(at),
        holes: [],
        footM: footM + u0 * height.metres,
        topM: footM + u1 * height.metres,
        top: 'plain' as const,
        ...(box.opacity < 1 ? { opacity: box.opacity } : {}),
      };
    });
}

export interface ObjectShade {
  /** The hand-added things' solids, cast beside the roofs. */
  readonly prisms: readonly ScenePrism[];
  /** Where the scan's shade is cut: each found crown, and each found thing turned to cast none. */
  readonly cuts: readonly RoofCut[];
}

/** One thing's solids, by its id. */
export interface ThingSolids {
  readonly id: string;
  readonly prisms: readonly ScenePrism[];
}

/** A lightning rod stands free on its roof and casts as a thing does. */
const rodCasters = (
  document: StudioDocument,
  scene: Pick<RoofScene, 'prisms' | 'faces' | 'levels'>,
  roofIndex: ReadonlyMap<string, number>,
): readonly ThingSolids[] =>
  (document.panels?.safety.rods ?? []).map(({ id, on, at, height }) => {
    const footM = objectFootAt({ ...scene, walls: [], skins: [] }, roofIndex.get(on) ?? null, at);
    const prism: ScenePrism = {
      ...{ roof: OBJECT_PRISM_ROOF, part: 'body', holes: [], top: 'plain' },
      outer: rodRing(at),
      footM,
      topM: footM + height.metres,
      opacity: ROD_OPACITY,
    };
    return { id, prisms: [prism] };
  });

/** An inverter that stands on a roof or on the ground casts as its case on its stand does. */
const boxCasters = (
  document: StudioDocument,
  scene: Pick<RoofScene, 'prisms' | 'faces' | 'levels'>,
  roofIndex: ReadonlyMap<string, number>,
): readonly ThingSolids[] =>
  boxThingsOf(document).map(({ id, on, body }) => {
    const roof = on === null ? null : (roofIndex.get(on) ?? null);
    const footM = objectFootAt({ ...scene, walls: [], skins: [] }, roof, body.at);
    return { id, prisms: castersOf(body, footM) };
  });

/** Every thing as it stands, whether it casts here or not: one with an outline, or that the scan found and is no tree, as a block. */
export function thingSolidsOf(
  document: StudioDocument,
  scene: Pick<RoofScene, 'prisms' | 'faces' | 'levels'>,
): readonly ThingSolids[] {
  const roofIndex = new Map(document.roofs.map((roof, i) => [roof.id, i]));
  const things = objectsOf(document).map((object): ThingSolids => {
    const roof = object.on === undefined ? null : (roofIndex.get(object.on) ?? null);
    const footM = objectFootAt({ ...scene, walls: [], skins: [] }, roof, object.at);
    if (object.outline === undefined && castsFromModel(object))
      return { id: object.id, prisms: castersOf(object, footM) };
    const block: ScenePrism = {
      ...{ roof: OBJECT_PRISM_ROOF, part: 'body', holes: [], top: 'plain' },
      ...{ outer: footprintOf(object), footM, topM: footM + object.height.metres },
    };
    return { id: object.id, prisms: [block] };
  });
  return [
    ...things,
    ...boxCasters(document, scene, roofIndex),
    ...rodCasters(document, scene, roofIndex),
  ];
}

/** The things' part of the one shade model, at the places `scene` was built from. */
export function objectShadeOf(
  document: StudioDocument,
  scene: Pick<RoofScene, 'prisms' | 'faces' | 'levels'>,
): ObjectShade {
  const roofIndex = new Map(document.roofs.map((roof, i) => [roof.id, i]));
  const prisms: ScenePrism[] = [];
  const cuts: RoofCut[] = [];
  for (const object of objectsOf(document)) {
    const roof = object.on === undefined ? null : (roofIndex.get(object.on) ?? null);
    const footM = objectFootAt({ ...scene, walls: [], skins: [] }, roof, object.at);
    const casts = objectSwitchOf(object, 'castsShadow');
    const fromModel = castsFromModel(object);
    if (casts && fromModel) prisms.push(...castersOf(object, footM));
    if (object.found !== undefined && (fromModel || !casts)) {
      cuts.push({
        outline: cutOutlineOf(object),
        topM: footM + object.height.metres,
        marginM: THING_CUT_MARGIN_M,
        ...(fromModel ? { upToTop: true as const } : {}),
      });
    }
  }
  for (const casters of [boxCasters, rodCasters])
    prisms.push(...casters(document, scene, roofIndex).flatMap((thing) => thing.prisms));
  return { prisms, cuts };
}

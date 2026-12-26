import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { objectsOf } from './objects-edit';
import { roofMaterialLike, roofOnSlab } from './panel-holds';
import { thingRing } from './panel-room-blocks';
import type { PanelArea } from './panels';
import { OPENS_UP } from './panels-cut';
import type { RoofFacts } from './roof-levels';
import { roofFloorM, roofShapeNow } from './roof-levels';
import { edgesOf, parapetInM, parapetNow } from './roof-open-edges';
import { objectKindOf, type SiteObject } from './site-objects';
import type { SteelFloor, StudioSteel } from './steel';
import type { SteelClash } from './steel-maker';
import { fallOf } from './steel-maker-floor';
import {
  type P2,
  ringBoxOf,
  type SteelFall,
  type SteelKeepOff,
  type SteelRoofSite,
  type SteelSite,
} from './steel-maker-input';
import { boxThingsOn } from './wiring-things';

/**
 * Each roof as the feet meet it: its outline and the inner face of its walls, what
 * stands on it, the free ways a person keeps, the floor a person described. Pure reading of the
 * design: the maker decides nothing here.
 */

/** A drain's half width: a foot keeps this and its own half from the drain's middle. */
const DRAIN_HALF_M = 0.1;
/** A safety rail's or a lifeline's post, as wide as a foot keeps off its line. */
const SAFETY_POST_HALF_M = 0.1;
/** A lightning rod's own foot. */
export const ROD_FOOT_HALF_M = 0.15;
/** A slab joint: the block may not sit across it. */
const JOINT_HALF_M = 0;

const p2 = (at: GroundPoint): P2 => [at.east, at.north];

function area(why: SteelClash, corners: readonly GroundPoint[], id?: string): SteelKeepOff {
  const ring = corners.map(p2);
  return { why, ring, box: ringBoxOf(ring), ...(id === undefined ? {} : { id }) };
}

function line(why: SteelClash, points: readonly GroundPoint[], apart: number): SteelKeepOff {
  // One point is a line of no length: the foot keeps `apart` from it.
  const ring =
    points.length === 1
      ? [p2(points[0] as GroundPoint), p2(points[0] as GroundPoint)]
      : points.map(p2);
  return { why, ring, apart, box: ringBoxOf(ring) };
}

/** A thing on the roof: its true shape, with no gap — the foot's own clear gap is added by the maker. */
function thingOff(object: SiteObject): SteelKeepOff {
  const kind = objectKindOf(object.kind);
  const opens = OPENS_UP.has(kind);
  const lid = kind === 'roof_hatch' ? Math.max(object.width.metres, object.depth.metres) : 0;
  return {
    ...area(opens ? 'opening' : 'thing', thingRing(object, 0), object.id),
    heightM: object.height.metres,
    ...(lid > 0 ? { lidM: lid } : {}),
  };
}

/** What a person said of this roof's floor: its own; with none, the first of its sides'. */
const floorOf = (steel: StudioSteel | undefined, roof: Roof): SteelFloor | undefined =>
  steel?.floors.find((floor) => floor.on === roof.id && floor.side === undefined) ??
  steel?.floors.find((floor) => floor.on === roof.id);

function floorOffs(floor: SteelFloor | undefined): SteelKeepOff[] {
  if (floor === undefined) return [];
  return [
    ...(floor.drains ?? []).map((at) => line('drain', [at], DRAIN_HALF_M)),
    ...(floor.joints ?? []).map((points) => line('joint', points, JOINT_HALF_M)),
    // Where the house below ends: an area past it, or the line itself.
    ...(floor.ends ?? []).map((points) =>
      points.length > 2 ? area('house_end', points) : line('house_end', points, 0),
    ),
  ];
}

/** The floor's fall: level until a person sets one. */
function fallFor(floor: SteelFloor | undefined, ring: readonly P2[]): SteelFall | null {
  const fallIn = floor?.fallIn?.value;
  const to = floor?.fallTo;
  if (fallIn === undefined || fallIn <= 0 || to === undefined) return null;
  const drains = to === 'drains' ? (floor?.drains ?? []).map(p2) : [];
  const down: P2 | null =
    to === 'drains'
      ? null
      : [Math.sin((to.deg * Math.PI) / 180), Math.cos((to.deg * Math.PI) / 180)];
  // A fall to drains no one marked yet: the floor stays level until they are.
  if (down === null && drains.length === 0) return null;
  const top = Math.max(...ring.map(([e, n]) => fallOf({ down, drains }, e, n)));
  return { per: 1 / fallIn, down, drains, top };
}

/** How far each side's wall stands in from it: the parapet's thickness where a wall stands. */
export function sidesIn(
  document: StudioDocument,
  index: number,
  roof: Roof,
  facts: RoofFacts,
): number[] {
  const inM = parapetInM(parapetNow(document, roof, facts));
  return edgesOf(document, index, facts).map((stretches) =>
    stretches.some((stretch) => stretch.wall) ? inM : 0,
  );
}

function roofSite(
  document: StudioDocument,
  facts: RoofFacts,
  steel: StudioSteel | undefined,
  index: number,
): SteelRoofSite {
  const roof = document.roofs[index] as Roof;
  const ring = roof.corners.map(p2);
  const things = objectsOf(document).filter((object) => object.on === roof.id);
  const panels = document.panels;
  const floor = floorOf(steel, roof);
  const slab = roofOnSlab(roof, steel?.floors) ? floor : undefined;
  const material = roofMaterialLike(roof, steel?.floors);
  const keepFree = (panels?.keepFree ?? []).filter((free: PanelArea) => free.on === roof.id);
  const safety = panels?.safety;
  const walks = (steel?.walks ?? []).filter((walk) => walk.on === roof.id && walk.kind === 'path');
  return {
    ring,
    sideIn: sidesIn(document, index, roof, facts),
    keepOff: [
      ...things.map(thingOff),
      ...boxThingsOn(document, roof.id).map(({ body }) => thingOff(body)),
      ...keepFree.map((free) => area('keep_free', free.corners, free.id)),
      ...(safety?.lines ?? [])
        .filter((one) => one.on === roof.id)
        .map((one) => line('safety', [one.from, one.to], SAFETY_POST_HALF_M)),
      ...(safety?.rods ?? [])
        .filter((rod) => rod.on === roof.id)
        .map((rod) => line('safety', [rod.at], ROD_FOOT_HALF_M)),
      ...walks.map((walk) => line('walk', walk.line, walk.widthM.metres / 2)),
      ...floorOffs(slab),
    ],
    stubs: things
      .filter((object) => objectKindOf(object.kind) === 'column_stub')
      .map((object) => ({ id: object.id, ring: thingRing(object, 0).map(p2) })),
    fall: fallFor(slab, ring),
    beams:
      floor?.beams === undefined
        ? null
        : {
            ...{ every: floor.beams.every.metres, from: p2(floor.beams.from) },
            ...{ deg: floor.beams.deg, ours: floor.beams.every.setBy === 'system' },
          },
    onBeams: material === 'stone_slab',
    starts: (floor?.start ?? []).map(({ at, toward }) => ({ at: p2(at), toward: p2(toward) })),
    material,
    shape: roofShapeNow(roof, facts),
    floors: (steel?.floors ?? []).filter((one) => one.on === roof.id),
    wallM: roofFloorM(document, index, facts),
  };
}

/** Every roof of a design as the feet meet it, in the design's order of roofs. */
export function steelSiteOf(
  document: StudioDocument,
  facts: RoofFacts,
  steel: StudioSteel | undefined,
  carryM?: number,
): SteelSite {
  return {
    roofs: document.roofs.map((_, index) => roofSite(document, facts, steel, index)),
    ...(carryM === undefined ? {} : { carryM }),
  };
}

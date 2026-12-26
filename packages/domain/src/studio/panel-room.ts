import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { objectsOf } from './objects-edit';
import { holdOn, holdsFor, roofMaterialLike } from './panel-holds';
import type { KnownHold, RoofTakesNone } from './panel-layout';
import { type RoomBlock, type RoomInput, roomBlocksOf, sideBlocksOf } from './panel-room-blocks';
import { LEVEL_GROUND, type RowGround } from './panel-rows';
import { groundOf, seenAlong } from './panel-stand';
import { openStretchesOn } from './panel-way-edges';
import { movedIn, type Plane, planeOf } from './roof-cuts';
import type { FaceEdge } from './roof-faces';
import { carvedOutOf, roofKindOf } from './roof-kind';
import { type RoofFacts, roofMaterialNow, roofShapeNow, roofSloped } from './roof-levels';
import {
  isRoofFixedLike,
  materialMounting,
  type RoofMaterial,
  type RoofMounting,
} from './roof-material';
import { parapetInM, parapetNow } from './roof-open-edges';
import { farFromEdge } from './roof-polygons';
import type { SceneFace } from './roof-scene';
import { faceEdgeIn, type SideSpare, setbackLines } from './roof-setback';

/**
 * Where on a design's roofs a panel may stand: each flat roof, and each side of a
 * sloped one, as the ground inside its edge gap, and everything on it that keeps panels away, each
 * with its reason. The fill, the reasons an empty place gives and the way people walk all read it.
 */

/** One place panels may go: a flat roof, or one side of a sloped roof. */
export interface PanelRoom {
  readonly roof: number;
  /** The roof's id. */
  readonly on: string;
  /** Which of its roof's sides it is; `null` on a flat roof. */
  readonly side: number | null;
  readonly ground: RowGround;
  /** How high its surface stands above the datum at a place. */
  readonly deck: Plane;
  /** The ground inside the edge gap, the photo's spare left out: rings as `setbackLines` gives them. */
  readonly usable: readonly (readonly GroundPoint[])[];
  readonly blocks: readonly RoomBlock[];
}

/** A roof as the Panels step reads it. */
export interface RoofRooms {
  readonly roof: number;
  readonly on: string;
  readonly mounting: RoofMounting;
  /**
   * What it holds its panels as (`roofMaterialLike`): some materials take fewer holds than their
   * family (`holdsFor`).
   */
  readonly material: RoofMaterial;
  readonly none: RoofTakesNone | null;
  readonly rooms: readonly PanelRoom[];
}

/** How panels are fixed on a roof. */
export function roofMountingOf(roof: Roof): RoofMounting {
  const like = roof.material?.fixedLike;
  return materialMounting(
    roofMaterialNow(roof),
    like !== undefined && isRoofFixedLike(like) ? like : null,
  );
}

/** The hold a roof's rows start with: the one a person asked of it, where its material allows that. */
export function startHoldOf(
  document: StudioDocument,
  on: string,
  sloped: boolean,
): KnownHold | null {
  const roof = document.roofs.find(({ id }) => id === on);
  const asked = document.panels?.setups.find((setup) => setup.on === on)?.hold ?? null;
  return roof === undefined
    ? null
    : holdOn(roofMountingOf(roof), sloped, roofMaterialLike(roof, document.steel?.floors), asked);
}

/** The rooms asked for otherwise than the roofs are now. */
export interface RoomsAs {
  /** No spare for a side traced from a photo: every side measured. */
  readonly measured?: boolean | undefined;
  /** A rail along every edge that has no wall. */
  readonly railed?: boolean | undefined;
}
type RoomAsk = RoomInput & RoomsAs;

/** The spare kept along each side of a roof that was traced from a photo. */
const spareOf =
  (roof: Roof, { panel, measured }: RoomAsk): SideSpare =>
  (side) =>
    roof.edges[side] === 'traced' && measured !== true ? panel.photoSpareM : 0;

/** Why a roof holds no panel; `null` where it does. */
function noPanelsOn(input: RoomAsk, index: number, roof: Roof): RoofTakesNone | null {
  const mounting = roofMountingOf(roof);
  if (mounting === 'none') return 'material';
  if (roofShapeNow(roof, input.facts) === 'dome') return 'shape';
  // No hold lies on it, as a sloped roof garden: an engineer draws its frame.
  const material = roofMaterialLike(roof, input.document.steel?.floors);
  if (holdsFor(mounting, roofSloped(roof, input.facts), material).length === 0) return 'engineer';
  if (roofKindOf(roof) !== 'stair_room') return null;
  // Panels on a stair room are a person's own choice: their card holds it.
  const asked = input.document.panels?.setups.some((setup) => setup.on === roof.id) === true;
  if (asked || input.railed === true) return null;
  return openStretchesOn(input, index).length === 0 ? null : 'no_wall';
}

/**
 * How far panels keep from one edge of a side: its gap with the photo's spare, `along` the share of them
 * seen from above, and the wall's thickness, which is level; `gapAlone` for the gap a person reads.
 */
export function edgeInOf(input: RoomAsk, index: number, roof: Roof, gapAlone = false) {
  const { document, facts, panel, worked } = input;
  const wallIn = gapAlone ? 0 : parapetInM(parapetNow(document, roof, facts));
  const spare = gapAlone ? () => 0 : spareOf(roof, input);
  const own = facts.setbackByEdge;
  const lined = (hipOrValley: number): RoofFacts => ({
    ...facts,
    setbackByEdge: {
      eave: own?.eave ?? null,
      gableEnd: own?.gableEnd ?? null,
      ridge: own?.ridge ?? panel.ridgeM,
      hipOrValley: own?.hipOrValley ?? hipOrValley,
    },
  });
  const ridged = lined(panel.ridgeM);
  const valleyed = lined(panel.valleyM);
  const rims = carvedOutOf(document, roof);
  return (from: GroundPoint, to: GroundPoint, kind: FaceEdge, along = 1): number => {
    const middle = { east: (from.east + to.east) / 2, north: (from.north + to.north) / 2 };
    const outer = farFromEdge(middle, roof.corners) < RIM_M;
    // A step up inside the roof: a monitor's raised middle, a sawtooth's glass. A hole's rim is not.
    if (kind === 'wall' && !outer) {
      const rim = rims.some((hole) => farFromEdge(middle, hole.corners) < RIM_M);
      if (!rim) return panel.wallGapM * along;
    }
    // A one-way roof's high edge is named a ridge, and it is still the roof's own edge.
    const edge = { from, to, kind: outer && own === null ? ('eave' as const) : kind };
    const by = kind === 'valley' ? valleyed : ridged;
    const edges = worked.edges[index] ?? [];
    const gapM = faceEdgeIn(roof, edges, 0, by, edge, spare);
    return gapM * along + faceEdgeIn(roof, edges, wallIn, by, edge, spare) - gapM;
  };
}
/** An edge this near a hole's outline is its rim, in metres. */
const RIM_M = 0.01;

/** One side of a sloped roof as a place for panels. */
function sideRoom(
  input: RoomAsk,
  at: { readonly index: number; readonly roof: Roof; readonly side: number },
  face: SceneFace,
  inOf: ReturnType<typeof edgeInOf>,
  blocks: readonly RoomBlock[],
): PanelRoom {
  const deck = planeOf(face.corners);
  const ground = groundOf(deck);
  const along = seenAlong(input.facts, ground.slopeDeg);
  const distances = face.corners.map((from, i) => {
    const to = face.corners[(i + 1) % face.corners.length] as GroundPoint;
    return inOf(from, to, face.edges[i] ?? 'eave', along);
  });
  const own = at.roof.setback?.metres ?? input.facts.setbackM;
  const holes = face.holes.map((hole) => ({
    corners: hole,
    distances: hole.map(() => own * along),
  }));
  return {
    roof: at.index,
    on: at.roof.id,
    side: at.side,
    ground,
    deck,
    usable: movedIn(face.corners, distances, holes),
    blocks,
  };
}

/** Where panels may go on one roof. */
function roomsOn(input: RoomAsk, index: number, roof: Roof): PanelRoom[] {
  const { document, facts, scene } = input;
  const blocks = roomBlocksOf(input, index, roof);
  const sides = scene.faces.filter((face) => face.roof === index);
  if (sides.length > 0) {
    const inOf = edgeInOf(input, index, roof);
    const all = [...blocks, ...sideBlocksOf(input, index, roof)];
    return sides.map((face, side) => sideRoom(input, { index, roof, side }, face, inOf, all));
  }
  return [
    {
      roof: index,
      on: roof.id,
      side: null,
      ground: LEVEL_GROUND,
      deck: { a: scene.levels[index]?.topM ?? 0, b: 0, c: 0 },
      usable: setbackLines(document, index, facts, spareOf(roof, input)),
      blocks,
    },
  ];
}

/** Every roof of the design with the places its panels may go, in the design's order. */
export function panelRoomsOf(design: RoomInput, as: RoomsAs = {}): readonly RoofRooms[] {
  const input = { ...design, ...as };
  return input.document.roofs.flatMap((roof, index): RoofRooms[] => {
    if (roofKindOf(roof) === 'hole') return [];
    const none = noPanelsOn(input, index, roof);
    return [
      {
        roof: index,
        on: roof.id,
        mounting: roofMountingOf(roof),
        material: roofMaterialLike(roof, input.document.steel?.floors),
        none,
        rooms: none === null ? roomsOn(input, index, roof) : [],
      },
    ];
  });
}

/**
 * One roof's rooms with its own edge gap at 0: its walls, the photo's spare, and the gaps the market gives
 * at a ridge, a hip or a valley still keep panels back.
 */
export function roomsNoGap(input: RoomInput, index: number): readonly PanelRoom[] {
  const { document } = input;
  const roof = document.roofs[index];
  if (roof === undefined) return [];
  const sides = roof.sides?.map(({ setbackM: _own, ...side }) => side);
  const bare: Roof = {
    ...{ ...roof, setback: { metres: 0, setBy: 'person' } },
    ...(sides === undefined ? {} : { sides }),
  };
  const roofs = document.roofs.map((each, at) => (at === index ? bare : each));
  return roomsOn({ ...input, document: { ...document, roofs } }, index, bare);
}

/** The things of the design that stand on a roof. */
export const thingsOn = (document: StudioDocument, roof: Roof) =>
  objectsOf(document).filter((object) => object.on === roof.id);

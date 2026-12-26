import type { PanelMarketFacts } from '../format/panel-facts';
import type { Roof, StudioDocument } from './document';
import { type GroundPoint, ringBox } from './ground';
import { objectsOf } from './objects-edit';
import { type Quad, squareRound, turnOf } from './panel-quads';
import { rodKeeps } from './panel-rods';
import { seenAlong } from './panel-stand';
import { besideThing, thingBox, thingHalves } from './panel-thing-box';
import { needsSun, OPENS_UP } from './panels-cut';
import { roofSlopeDeg } from './roof-built';
import { movedIn } from './roof-cuts';
import { takenOutOf } from './roof-free-ground';
import { carvedOutOf, roofKindOf, standsOn } from './roof-kind';
import type { RoofFacts } from './roof-levels';
import type { RoofScene } from './roof-scene';
import { stairsOf } from './roof-stairs';
import type { RoofsWorked } from './roof-worked';
import {
  type ObjectKind,
  objectKeepClearOf,
  objectKindOf,
  objectShapeOf,
  objectSwitchOf,
  type SiteObject,
} from './site-objects';
import { boxThingsOn } from './wiring-things';

/** What keeps panels off a part of a roof, each with the ground it takes and its reason. */

/** What the rooms are read from: a design, its 3D model and what was worked out of it. */
export interface RoomInput {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly panel: PanelMarketFacts;
  readonly scene: Pick<RoofScene, 'faces' | 'levels'>;
  readonly worked: RoofsWorked;
}

/** Why a part of a roof stays empty for what stands there. */
export type BlockReason =
  /** A thing: its own gap round it. */
  | 'thing'
  /** It must stay open to the sky: a hatch, a skylight, a vent, a chimney. */
  | 'opening'
  /** The clear path in front of the stairs. */
  | 'stairs'
  /** The place people come up, where no stairs say it. */
  | 'way_up'
  /** An open shed stands over it. */
  | 'shed'
  /** The walls of a roof that stands on a sloped side, with their gap: a flat roof's edge leaves those out. */
  | 'wall'
  /** What is cut out of a sloped roof, with the roof's own gap. */
  | 'rim'
  /** An area a person keeps free. */
  | 'free'
  /** A lightning rod. */
  | 'rod'
  /** An inverter on its stand, with the place before it. */
  | 'box'
  /** A way across the rows. */
  | 'cross_way';

export interface RoomBlock {
  readonly why: BlockReason;
  readonly ring: readonly GroundPoint[];
  /** The thing, the area or the roof it is for, by id. */
  readonly id?: string;
  /**
   * A raised row may stand over it once its low edge is this far over the roof; absent, nothing ever
   * does.
   */
  readonly overM?: number;
  /** The thing itself, where it needs the sun: a row on its sun side keeps a winter gap from it. */
  readonly sunRing?: readonly GroundPoint[];
}

/** The things a raised row may stand over: a lid is reached from below. */
const STANDS_UNDER: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'water_tank',
  'water_tank_stand',
  'water_tank_rcc',
  'ac_unit',
  'hvac',
]);
/** Whether a raised row may stand over a thing of this kind. */
export const standsUnderRow = (kind: ObjectKind): boolean => STANDS_UNDER.has(kind);

/** A round thing is read as this many corners. */
const ROUND_CORNERS = 16;
/** Its corners this many times as far out, its sides touch the circle and none cuts it. */
const ROUND_OUT = 1 / Math.cos(Math.PI / ROUND_CORNERS);

/** A round thing's corners, `gapM` past it: on that circle, or `out` times as far. */
function roundRing(object: SiteObject, gapM: number, out = 1): GroundPoint[] {
  const { w, d } = thingHalves(object, gapM);
  return Array.from({ length: ROUND_CORNERS }, (_, i) => {
    const way = (2 * Math.PI * i) / ROUND_CORNERS;
    return besideThing(object, w * out * Math.cos(way), d * out * Math.sin(way));
  });
}

/** The ground a thing itself takes, `gapM` past it: a round one's corners lie on its circle, so two side by side only touch. */
export const thingGround = (object: SiteObject, gapM: number): GroundPoint[] =>
  objectShapeOf(object) === 'round' ? roundRing(object, gapM) : thingBox(object, gapM);

/** The ground a thing keeps clear, its gap with it: outside a round one's circle, so no panel cuts into its gap. */
export const thingRing = (object: SiteObject, gapM: number): GroundPoint[] =>
  objectShapeOf(object) === 'round' ? roundRing(object, gapM, ROUND_OUT) : thingBox(object, gapM);

/** The things on a roof that keep panels away. */
function thingBlocks(input: RoomInput, roof: Roof): RoomBlock[] {
  return objectsOf(input.document).flatMap((object): RoomBlock[] => {
    if (object.on !== roof.id || !objectSwitchOf(object, 'blocksPanels')) return [];
    const kind = objectKindOf(object.kind);
    const ring = thingRing(object, objectKeepClearOf(object));
    const over = standsUnderRow(kind) ? { overM: object.height.metres + input.panel.overLidM } : {};
    const sun = needsSun(object) ? { sunRing: thingRing(object, 0) } : {};
    const why = OPENS_UP.has(kind) ? 'opening' : 'thing';
    return [{ why, ring, id: object.id, ...over, ...sun }];
  });
}

/** The inverters that stand on a roof. */
const boxBlocks = ({ document }: RoomInput, roof: Roof): RoomBlock[] =>
  boxThingsOn(document, roof.id).map(({ id, kept, overM }) => ({
    why: 'box',
    ring: kept,
    id,
    overM,
  }));

/** The ground kept at a place people come up: room to step off a ladder. */
export const wayUpGround = (at: GroundPoint): Quad => squareRound(at, WAY_UP_HALF_M);
const WAY_UP_HALF_M = 0.45;

/** The clear ground where people come onto a roof: before its stairs, and where a person set it. */
function wayUpBlocks(input: RoomInput, index: number, roof: Roof): RoomBlock[] {
  const { document, facts, worked } = input;
  const stairs = stairsOf(document, worked.edges, facts.clearPathM);
  const holder = stairs === null ? undefined : document.roofs[stairs.roof];
  const onto =
    stairs === null || holder === undefined
      ? null
      : stairs.outside
        ? stairs.roof
        : standsOn(document, holder);
  const path: RoomBlock[] =
    stairs !== null && onto === index ? [{ why: 'stairs', ring: stairs.strip }] : [];
  const set = (document.panels?.safety.waysUp ?? [])
    .filter((way) => way.on === roof.id)
    .map(({ id, at }): RoomBlock => ({ why: 'way_up', ring: wayUpGround(at), id }));
  return [...path, ...set];
}

/** The open sheds that stand over a roof: panels go on the shed, never under it. */
const shedBlocks = (document: StudioDocument, index: number): RoomBlock[] =>
  document.roofs.flatMap((other): RoomBlock[] =>
    roofKindOf(other) === 'open_shed' && standsOn(document, other) === index
      ? [{ why: 'shed', ring: other.corners, id: other.id }]
      : [],
  );

/** An outline `byM` wider on every side, its corners kept square. */
function grownBy(corners: readonly GroundPoint[], byM: number): readonly GroundPoint[] {
  const { west, east, south, north } = ringBox(corners, FAR_GAPS * byM + 1);
  const round = [
    { east: west, north: south },
    { east, north: south },
    { east, north },
    { east: west, north },
  ];
  // The ground round it, moved in from it alone: what is left out of that is the outline, wider.
  const hole = turnOf(corners) > 0 ? [...corners].reverse() : corners;
  const left = movedIn(
    round,
    round.map(() => 0),
    [{ corners: hole, distances: hole.map(() => byM) }],
  );
  return left.find((ring) => turnOf(ring) < 0) ?? corners;
}
/** A sharp corner grows this many gaps out at most. */
const FAR_GAPS = 20;

/**
 * What else a sloped roof's sides keep off, whichever side it lies on: the roofs that stand there on walls of
 * their own, for the sides run on under them, and what is cut out of it, whose gap may reach over a fold.
 */
export function sideBlocksOf(
  { document, facts, panel }: RoomInput,
  index: number,
  roof: Roof,
): readonly RoomBlock[] {
  const carved = carvedOutOf(document, roof);
  const ownM = roof.setback?.metres ?? facts.setbackM;
  // A market with a gap for each kind of edge keeps the roof's own gap from that wall.
  const wallM = facts.setbackByEdge === null ? panel.wallGapM : Math.max(panel.wallGapM, ownM);
  const rimM = ownM * seenAlong(facts, roofSlopeDeg(roof, facts));
  return takenOutOf(document, index).map((other): RoomBlock => {
    const isRim = carved.includes(other);
    const ring = grownBy(other.corners, isRim ? rimM : wallM);
    return { why: isRim ? 'rim' : 'wall', ring, id: other.id };
  });
}

/** Everything that keeps panels off a roof inside its edge gap. */
export function roomBlocksOf(input: RoomInput, index: number, roof: Roof): readonly RoomBlock[] {
  const { document } = input;
  const free = (document.panels?.keepFree ?? [])
    .filter((area) => area.on === roof.id)
    .map((area): RoomBlock => ({ why: 'free', ring: area.corners, id: area.id }));
  const rods = (document.panels?.safety.rods ?? [])
    .filter((rod) => rod.on === roof.id)
    .map(({ id, at }): RoomBlock => ({ why: 'rod', ring: rodKeeps(at), id }));
  return [
    ...thingBlocks(input, roof),
    ...boxBlocks(input, roof),
    ...rods,
    ...wayUpBlocks(input, index, roof),
    ...shedBlocks(document, index),
    ...free,
  ];
}

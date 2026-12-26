import type { RoofMarketFacts } from '../format/roof-facts';
import type { Roof, StudioDocument } from './document';
import { groundRoofHeightM, ROOF_HEIGHT_MAX_M, ROOF_HEIGHT_MIN_M } from './roof-height';
import { roofKindOf, roofPlaceOf, standsOn } from './roof-kind';
import {
  materialStart,
  ROOF_MATERIAL_START,
  ROOF_SHAPES,
  type RoofMaterial,
  type RoofShape,
  roofMaterialOf,
} from './roof-material';
import type { RoofKind } from './roof-parts';

/**
 * How high each roof stands, and what it is like where nothing is stored.
 * A roof on the ground stands a plinth and a storey up; a stair room and an open shed stand the
 * market's stair-room height above their roof, an upper floor a storey above it; a hole is open
 * down to the floor below. Every such value is the system's, `assumed`, until a person sets it.
 */

/** What the market says of its roofs, with its storey height. */
export interface RoofFacts extends RoofMarketFacts {
  readonly storeyHeightM: number;
  /** Panels keep this far from a wall that stands on the roof: a stair room's, an upper floor's. */
  readonly wallGapM: number;
  /** A wall at the edge this high stops a fall. */
  readonly fallWallM: number;
}

/** The roof facts of a market's formats: its pack's roof values, its storey, its wall gap and the wall that stops a fall. */
export function roofFactsOf(formats: {
  readonly roof: RoofMarketFacts;
  readonly storeyHeightM: number;
  readonly panels: { readonly wallGapM: number; readonly fallWallM: number };
}): RoofFacts {
  return {
    ...formats.roof,
    storeyHeightM: formats.storeyHeightM,
    wallGapM: formats.panels.wallGapM,
    fallWallM: formats.panels.fallWallM,
  };
}

/** A roof's height above what it stands on, in metres: its own, or its kind's first height. */
export function roofOwnHeightM(document: StudioDocument, roof: Roof, facts: RoofFacts): number {
  if (roof.height !== null) return roof.height.metres;
  const kind = roofKindOf(roof);
  const onRoof = standsOn(document, roof) !== null;
  if (kind === 'stair_room') return facts.stairRoomHeightM;
  if (kind === 'upper_floor') return facts.storeyHeightM;
  if (kind === 'open_shed') return onRoof ? facts.stairRoomHeightM : facts.storeyHeightM;
  if (kind === 'dormer' || kind === 'hole') return 0;
  return groundRoofHeightM({ storeyHeightM: facts.storeyHeightM, roof: facts });
}

/** The kinds whose height is counted from the roof they stand on, and said. */
const SAID_ABOVE: readonly RoofKind[] = ['stair_room', 'upper_floor', 'open_shed'];

/** How far a roof stands above the roof under it, for the kinds that say so; else `null`. */
export function saidAboveM(document: StudioDocument, roof: Roof, facts: RoofFacts): number | null {
  const says = SAID_ABOVE.includes(roofKindOf(roof)) && standsOn(document, roof) !== null;
  return says ? roofOwnHeightM(document, roof, facts) : null;
}

/** No chain of roofs standing on roofs is longer: a guard against links stored in a ring. */
const DEEPEST = 64;

/**
 * A roof's floor above the ground, in metres: its own height on top of the roof it stands on, and
 * that roof's on its own. A hole's floor is the floor below the roof it is part of.
 */
export function roofFloorM(document: StudioDocument, index: number, facts: RoofFacts): number {
  let total = 0;
  let at: number | null = index;
  for (let depth = 0; at !== null && depth < DEEPEST; depth++) {
    const roof = document.roofs[at];
    if (roof === undefined) break;
    total += roofOwnHeightM(document, roof, facts);
    at = standsOn(document, roof);
  }
  const roof = document.roofs[index];
  if (roof === undefined || roofKindOf(roof) !== 'hole') return total;
  const part = roofPlaceOf(document, roof.partOf);
  return part < 0 ? 0 : Math.max(roofFloorM(document, part, facts) - facts.storeyHeightM, 0);
}

/** A floor this little above what a roof stands on is no floor of its own. */
const NO_FLOOR_M = 1e-3;

/**
 * Whether a hole is open right through its roof, down to what that roof stands on: the roof is no
 * higher than a storey, so there is no floor below it to stop at.
 */
export function holeOpensThrough(document: StudioDocument, hole: Roof, facts: RoofFacts): boolean {
  const owner = document.roofs[roofPlaceOf(document, hole.partOf)];
  if (owner === undefined) return true;
  return roofOwnHeightM(document, owner, facts) - facts.storeyHeightM < NO_FLOOR_M;
}

/**
 * A roof's height once it stands on something else (`now`), counted from there, so its top stays where
 * it was, up to the highest a roof may stand; none where that leaves no height, and the roof stands as
 * its kind does. `document` holds what it stood on and what it stands on.
 */
export function heightCountedAgain(
  document: StudioDocument,
  was: Roof,
  now: Roof,
  facts: RoofFacts,
): Roof['height'] {
  const { height } = was;
  if (height === null) return null;
  const baseOf = (roof: Roof) => {
    const under = standsOn(document, roof);
    return under === null ? 0 : roofFloorM(document, under, facts);
  };
  const metres = Math.round((height.metres + baseOf(was) - baseOf(now)) * 100) / 100;
  if (metres < ROOF_HEIGHT_MIN_M) return null;
  return { ...height, metres: Math.min(metres, ROOF_HEIGHT_MAX_M) };
}

/** The height a roof stands at where none is set: its kind's first height. */
export function roofStartHeightM(document: StudioDocument, roof: Roof, facts: RoofFacts): number {
  return roofOwnHeightM(document, { ...roof, height: null }, facts);
}

/**
 * Each roof's top above the ground, in the order of the design's roofs: its floor — its low edge
 * where it slopes. A hole's is the top of the roof it is cut in, where its marks sit.
 */
export function roofTopsM(document: StudioDocument, facts: RoofFacts): number[] {
  return document.roofs.map((roof, index) => {
    if (roofKindOf(roof) !== 'hole') return roofFloorM(document, index, facts);
    const part = roofPlaceOf(document, roof.partOf);
    return part < 0 ? 0 : roofFloorM(document, part, facts);
  });
}

/** What a roof is made of: what is stored, read forgivingly, else the first material. */
export function roofMaterialNow(roof: Roof): RoofMaterial {
  return roof.material === undefined ? ROOF_MATERIAL_START : roofMaterialOf(roof.material.type);
}

/**
 * A roof's shape: what is stored where this build knows it, else what it starts as — an open
 * shed one slope, a sheet on posts, and any other roof what its material starts as. A flat dormer lies
 * hidden under the slope it is in, so one starts as a gable, unless a person gave it a height of its own.
 */
export function roofShapeNow(roof: Roof, facts: RoofFacts): RoofShape {
  const stored = roof.shape?.is;
  const known = ROOF_SHAPES.find((shape) => shape === stored);
  if (known !== undefined) return known;
  if (roofKindOf(roof) === 'open_shed') return 'shed';
  const start = materialStart(roofMaterialNow(roof), facts).shape;
  const hidden = roofKindOf(roof) === 'dormer' && roof.height?.setBy !== 'person';
  return start === 'flat' && hidden ? 'gable' : start;
}

/** Whether a roof's top slopes: every shape but flat. */
export function roofSloped(roof: Roof, facts: RoofFacts): boolean {
  return roofShapeNow(roof, facts) !== 'flat';
}

/**
 * Whether a roof has no height of its own to set: a hole is open down to the floor below, and a sloped
 * dormer's ridge stands just under the ridge of the roof it is in.
 */
export function heightIsBuilt(roof: Roof, facts: RoofFacts): boolean {
  const kind = roofKindOf(roof);
  return kind === 'hole' || (kind === 'dormer' && roofSloped(roof, facts));
}

/** Whether a roof has walls of its own down to what it stands on: an open shed stands on posts. */
export function roofHasWalls(roof: Roof): boolean {
  const kind = roofKindOf(roof);
  return kind !== 'open_shed' && kind !== 'hole';
}

/** Two floors this close in height are level, in metres. */
export const LEVEL_M = 0.05;

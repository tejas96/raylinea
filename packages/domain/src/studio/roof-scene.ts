import type { GroundPoint } from './ground';
import type { RoofSkin } from './roof-look-kinds';

/**
 * The model of a design's roofs as the 3D scene draws it: plain solids and
 * surfaces in metres, every height counted from the ground, so a roof standing on another stands
 * on that roof's top and nothing is stretched. The studio's kernel builds it (`roof-scene-build.ts`);
 * a screen only turns it into triangles.
 */

/** What an edge of a roof face is: a `break` is where a mansard's slope changes. */
export type FaceEdgeKind = 'eave' | 'wall' | 'ridge' | 'hip' | 'valley' | 'gable_end' | 'break';

/** What a solid is, which says how it is drawn. */
export type ScenePart =
  /** A roof's own walls and, where it is flat, its top. */
  | 'body'
  | 'parapet'
  /** A railing's posts and its rail. */
  | 'rail'
  /** A post an open shed stands on. */
  | 'post'
  /** An open shed's flat sheet. */
  | 'sheet'
  /** The floor a hole is open down to. */
  | 'floor';

/** An upright solid: an outline, with holes, standing between two heights. */
export interface ScenePrism {
  /** The roof it belongs to, by its place in the design. */
  readonly roof: number;
  readonly part: ScenePart;
  readonly outer: readonly GroundPoint[];
  readonly holes: readonly (readonly GroundPoint[])[];
  readonly footM: number;
  readonly topM: number;
  /** Its top is the roof's own top: it wears the picture. A sloped roof's walls have none. */
  readonly top: 'roof' | 'plain' | 'none';
  /**
   * A parapet on a sloped roof stands on the face at its edge: how far the face rises at each
   * corner of `outer`, added to its foot and its top there. Absent, it stands level.
   */
  readonly rise?: readonly number[];
  /**
   * How much of the sun it stops, 0 to 1: a thing's shade shape that lets some through — a tree's
   * crown. Absent, all of it.
   */
  readonly opacity?: number;
}

/** A point of the model: on the ground's plan, and its height above the ground. */
export interface ModelPoint extends GroundPoint {
  readonly up: number;
}

/** A sloped face of a roof: flat in itself, anticlockwise from above. It wears the picture. */
export interface SceneFace {
  readonly roof: number;
  readonly corners: readonly ModelPoint[];
  /** What is cut out of it: a hole that lies in the face. Each lies in the face's own plane. */
  readonly holes: readonly (readonly ModelPoint[])[];
  /** `edges[i]` runs from `corners[i]` to `corners[i + 1]`: a ridge or a hip takes a cap. */
  readonly edges: readonly FaceEdgeKind[];
  /**
   * The smooth face it is part of: the thin faces of one round side of its roof read as one — a
   * cone's, a round end's — and a mansard's lower and upper slopes there as two. Absent on any
   * other face.
   */
  readonly round?: number;
}

/** A wall that stands between a low edge and a high one: a gable end, a sawtooth's glass side. */
export interface SceneWall {
  readonly roof: number;
  /** A plaster end — under a gable, against a step — or a sawtooth's or a monitor's glass. */
  readonly kind: 'end' | 'glass';
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  /** The foot and the top at each end, above the ground. */
  readonly footM: number;
  readonly fromTopM: number;
  readonly toTopM: number;
}

/** Where a roof stands above the ground, and its top: its low edge where it slopes. */
export interface RoofLevel {
  readonly footM: number;
  readonly topM: number;
}

/** A roof's level, with the line its outline runs on: what a mark on the model is laid along. */
export interface RoofRimmed extends RoofLevel {
  /**
   * Side by side, the points of the outline at the height the roof has there: level on a flat roof; up
   * and over the ridge along a gable's end; both heights at a spot where one face stands over the next.
   */
  readonly rim: readonly (readonly ModelPoint[])[];
  /** The top's height over the middle of the outline. */
  readonly middleM: number;
}

export interface RoofScene {
  readonly prisms: readonly ScenePrism[];
  readonly faces: readonly SceneFace[];
  readonly walls: readonly SceneWall[];
  /** Each roof's level, in the order of the design's roofs. A hole's is the top of the roof it is cut in. */
  readonly levels: readonly RoofRimmed[];
  /** What each roof is made of, in the order of the design's roofs (`roof-look.ts`). */
  readonly skins: readonly RoofSkin[];
}

/** The top of the tallest roof; 0 with none. */
export const tallestTopM = ({ levels }: Pick<RoofScene, 'levels'>): number =>
  Math.max(0, ...levels.map((level) => level.topM));

export const NO_ROOF_SCENE: RoofScene = { prisms: [], faces: [], walls: [], levels: [], skins: [] };

/**
 * What a tap on the 3D model lands on: the nearest
 * thing the tap's line of sight meets — a roof's top, a sloped face, a side (its wall, or its edge
 * where it has none) or a ridge. A side is met within `reachM` of its edge, so a finger finds a
 * thin wall; a ridge within `reachM` of its line.
 */
export type RoofHit =
  | { readonly kind: 'roof'; readonly roof: number }
  /** `face`: on an Any-shape roof standing in faces drawn by hand, which of them. */
  | { readonly kind: 'face'; readonly roof: number; readonly face?: number }
  | { readonly kind: 'side'; readonly roof: number; readonly side: number }
  | { readonly kind: 'ridge'; readonly roof: number };

/**
 * Where the tap's line of sight crosses each height, on the ground's plan; `null` where it does
 * not (behind the camera). Two heights make the line.
 */
export type SightAt = (heightM: number) => GroundPoint | null;

/** What a finger touched: a wall of a roof, its top, or the ground. */
export interface Touched {
  /** The roof's place in the design; `null` for the ground. */
  readonly roof: number | null;
  readonly wall: boolean;
  readonly at: GroundPoint;
  readonly upM: number;
}

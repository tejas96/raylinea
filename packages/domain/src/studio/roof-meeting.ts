import type { GroundPoint } from './ground';
import type { RoofKind } from './roof-parts';

/**
 * How a new roof meets the roofs already standing, as a fact the roof step is handed.
 * The studio's kernel works it out (`roof-meet.ts`); the roof step, which
 * every device bundles, only reads it, so it names no geometry of its own.
 */

/** Where a new roof lies among the others. */
export type RoofPlace = 'apart' | 'beside' | 'inside' | 'partly_over' | 'over_whole';

/** A chip on the line after a roof closes: a kind to make it, or a move. */
export type MeetChoice = RoofKind | 'join' | 'cut_to_edge';

export interface RoofMeeting {
  readonly place: RoofPlace;
  /** The new roof's corners, moved onto the roofs it meets within 0.3 m. */
  readonly corners: readonly GroundPoint[];
  /** What it is first guessed to be, and the chips offered, the guess first. */
  readonly kind: RoofKind;
  readonly choices: readonly MeetChoice[];
  /** The roof it stands on — the highest under it — and the one it belongs to: the one it covers most. */
  readonly on: number | null;
  readonly partOf: number | null;
  /**
   * The roof Join would join it with, where the two make one outline: a level one first, else one that
   * stands by itself, at any height; `null` with none.
   */
  readonly joinWith: number | null;
  /** The one outline Join makes of the new roof and `joinWith`; `null` where it joins none. */
  readonly joined: readonly GroundPoint[] | null;
  /** It lies over the roof it covers most in more than one piece: across both arms of a C. */
  readonly across: boolean;
  /**
   * The roof the new one starts like — made of the same thing, with the same shape: the roof it
   * lies on, the neighbour Join would take, or else the first it meets; `null` for a roof apart,
   * which starts as the market's first roof does.
   */
  readonly startsLike: number | null;
  /**
   * Join is the first guess: the new roof starts like the neighbour it meets, so both are of one
   * material, and that neighbour slopes — two sloped roofs side by side would cut through each other.
   */
  readonly joinFirst: boolean;
  /** The guess rests on no measured height: it is marked to check. */
  readonly toCheck: boolean;
}

/**
 * How a hole fits the roof it is cut in, as the kernel works it out (`holeFitOf`): clear inside
 * stays as it is; along the roof's edge, the roof's outline takes the notch in its place; touching
 * at a corner alone, the hole moves clear onto these corners.
 */
export type HoleFit =
  | { readonly kind: 'inside' }
  | { readonly kind: 'notch'; readonly outline: readonly GroundPoint[] }
  | { readonly kind: 'moved'; readonly corners: readonly GroundPoint[] };

/** How a hole on these corners fits the roof on those: asked of the kernel, which knows the shapes. */
export type HoleFitter = (roof: readonly GroundPoint[], hole: readonly GroundPoint[]) => HoleFit;

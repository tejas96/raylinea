import type { WorldPoint } from './steel-sizes-view';

/** One way a dragged part goes: a unit way in the world, and how far back and on it may go along it. */
export interface SteelPullWay {
  readonly way: WorldPoint;
  /** In metres, ≤ 0. */
  readonly back: number;
  /** In metres, ≥ 0. */
  readonly on: number;
}

/**
 * What a drag of the picked purlin, join or lightning rod reads: what moves with it
 * — a purlin's bars in the maker's lists, a join's small part, a rod's top (a finger anywhere on it,
 * from its foot up, takes it) —, a point on it whose height the floor under the finger is read at, and
 * the ways it goes — a purlin up its panel, a join along the row, a rod along the row or across it,
 * each as far as it may (a rod: to a wall or its roof's edge).
 */
export type SteelPartPull = {
  readonly at: WorldPoint;
  readonly ways: readonly SteelPullWay[];
} & (
  | { readonly kind: 'purlin'; readonly bars: readonly number[] }
  | { readonly kind: 'join'; readonly spot: number }
  | { readonly kind: 'rod'; readonly top: WorldPoint }
);

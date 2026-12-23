import type { MakerBox } from './wiring-maker-box';

/**
 * The parts of a roof the inverters take (`T-M05-006`), in panels: what a share is made of, whichever way
 * it is worked out.
 */

/** Panels of one group. */
export interface Piece {
  readonly group: number;
  readonly panels: number;
}

/** What each box takes, in the order of the boxes. */
export type Share = readonly (readonly Piece[])[];

/** A group as a share sees it. `weight`: one panel of it, in panels of the design's first sort. */
export interface GroupSize {
  readonly sort: number;
  readonly building: number;
  readonly panels: number;
  readonly weight: number;
}

export interface MakerRoof {
  readonly groups: readonly GroupSize[];
  readonly boxes: readonly MakerBox[];
}

export const kwOf = (boxes: readonly MakerBox[]): number =>
  boxes.reduce((sum, { shareKw }) => sum + shareKw, 0);

/** The shortest string of a box on panels of this sort; none is endless. */
export const leastOn = ({ spans }: MakerBox, sort: number): number =>
  spans[sort]?.least ?? Number.POSITIVE_INFINITY;

export const weighed = ({ groups }: MakerRoof, pieces: readonly Piece[]): number =>
  pieces.reduce((sum, { group, panels }) => sum + panels * (groups[group]?.weight ?? 1), 0);

export const inBand = ({ band }: MakerBox, load: number): boolean =>
  load >= band.from && load <= band.to;

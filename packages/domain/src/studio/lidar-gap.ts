/**
 * A drawn roof's height against the scan (the LiDAR board, frame 11; L7): one rule
 * for Compare's pins and the roof's sheet, so the two never disagree.
 */

/** Heights this close agree: the roof is level with the scan. */
export const SAME_HEIGHT_M = 0.05;
const CM = 100;

export interface LidarGapFacts {
  /** A sloped roof is a slope, not one height. */
  readonly flat: boolean;
  /** The roof's own height. */
  readonly heightM: number;
  /** The scan's height for it, read clearly; `null` where it reads no roof, or unclearly. */
  readonly scanM: number | null;
  /** Its height is the system's, set from this very read: never off. */
  readonly systemHeight: boolean;
}

export type LidarGap =
  | { readonly kind: 'level' }
  /** Drawn this far over the scan; under it, below zero. */
  | { readonly kind: 'gap'; readonly metres: number };

/** A gap is said to the 10 cm, as LiDAR's moves are. */
const DM = 10;

/**
 * The roof's gap to the scan, said to the 10 cm (a gap of 5 to 9 cm reads as 10 cm, never as level);
 * `null` with nothing to say (a slope, no clear read).
 */
export function lidarGapOf(facts: LidarGapFacts): LidarGap | null {
  if (!facts.flat || facts.scanM === null) return null;
  const metres = facts.heightM - facts.scanM;
  // Read to the centimetre, so 6 m against 5.95 m is the 5 cm it reads as.
  const cm = Math.round(Math.abs(metres) * CM);
  return facts.systemHeight || cm < Math.round(SAME_HEIGHT_M * CM)
    ? { kind: 'level' }
    : {
        kind: 'gap',
        metres: (Math.sign(metres) * Math.max(1, Math.round(Math.abs(metres) * DM))) / DM,
      };
}

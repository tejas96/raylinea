import type { SteelCardNote } from '@raylinea/domain';
import type { SteelAnswer } from '@raylinea/domain/studio-kernel';
import type { WalkCounted } from './steel-walks-view';

/** The design's own steel as the step's lists read it. */
export interface SteelOwnSaid {
  readonly answer: SteelAnswer | null;
  /** It is still made, or made anew after a change. */
  readonly coming: boolean;
  /** The maker failed on it. */
  readonly failed: boolean;
  readonly notes: readonly SteelCardNote[];
  /** Each walkway's count, by its number. */
  readonly walks: readonly WalkCounted[];
  /** The kilos raised walkways put on their carrying legs' feet, by the leg's bar. */
  readonly loads: ReadonlyMap<number, number>;
}

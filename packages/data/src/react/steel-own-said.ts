import type { SteelCardNote } from '@raylinea/domain';
import type { SteelAnswer } from '@raylinea/domain/studio-kernel';
import { STANDING } from './steel-card-keys';
import type { WalkCounted } from './steel-walks-view';
import type { StepSteels } from './use-steel-made';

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

/** The design's own steel as the maker made it, `null` while the card stands or it is not in; and whether the maker failed on it. */
export function ownAnswerOf(
  steels: StepSteels,
  cardShown: boolean,
): { readonly ownGot: SteelAnswer | null; readonly failed: boolean } {
  const got = cardShown ? undefined : steels.answers.get(STANDING);
  return got === 'failed' ? { ownGot: null, failed: true } : { ownGot: got ?? null, failed: false };
}

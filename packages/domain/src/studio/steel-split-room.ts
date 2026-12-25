import type { StudioDocument } from './document';
import { type FaultInput, panelFaultsOf } from './panel-faults';
import { SPLIT_BY, type SplitBy } from './steel-edit-split';

/**
 * A row split in two takes more room than it had, and beside it may be the roof's edge, a thing or another
 * row. The split is tried with both halves giving way, then with one of them alone, and the first where
 * every panel still fits is taken; where none does, the one that leaves the fewest with no place, and how
 * many those are, so the question can say it.
 */

interface SplitRoomed {
  readonly document: StudioDocument;
  /** Which half gave way. */
  readonly by: SplitBy;
  /** How many more panels do not fit than before it, those of the rows beside it too. */
  readonly off: number;
}

/** `split`: the design with the row split, that half giving way; `null` past the rows a design holds. */
export function splitRoomed(
  before: StudioDocument,
  room: Omit<FaultInput, 'document'>,
  split: (by: SplitBy) => StudioDocument | null,
): SplitRoomed | null {
  // The whole design is counted: a half that runs into the next row leaves that row's panel no place too.
  const faultsOf = (document: StudioDocument) => panelFaultsOf({ ...room, document }).length;
  const had = faultsOf(before);
  let best: SplitRoomed | null = null;
  for (const by of SPLIT_BY) {
    const document = split(by);
    if (document === null) return null;
    const off = Math.max(0, faultsOf(document) - had);
    if (best === null || off < best.off) best = { document, by, off };
    if (off === 0) break;
  }
  return best;
}

import { bomReaderFor, type DrawingReader, mayHaveRates } from '@raylinea/domain';
import type { PaperToJoin, StoredPaper } from '../studio.paper.repository';

/** Whether a paper may stand in the set of this reader: it was made for them, and no price goes to a stranger. */
function fits(paper: StoredPaper, reader: DrawingReader): boolean {
  switch (paper.kind) {
    case 'set':
      return false;
    case 'drawings':
      return (paper.content.reader ?? 'all') === reader;
    case 'bom':
      return (
        paper.content.reader === bomReaderFor(reader) && (!paper.withRates || mayHaveRates(reader))
      );
    case 'energy':
    case 'basis':
    case 'handover':
    case 'roof':
      return true;
  }
}

/** Each building has a certificate of its own, and a plant that is built more than one paper; of every other kind a set has one. */
function nameIn(paper: StoredPaper): string {
  switch (paper.kind) {
    case 'roof':
      return `roof ${paper.content.roof}`;
    case 'handover':
      return `handover ${paper.content.what}`;
    default:
      return paper.kind;
  }
}

/**
 * Why these papers are no set. `not_theirs`: one was made for another reader, has rates that this one may not see, or
 * is a second of its kind; `not_one`: the design was saved between two of them, or one is of no version. A roof
 * certificate says itself of which version it is.
 */
export function setFaultOf(
  papers: readonly PaperToJoin[],
  reader: DrawingReader,
): 'not_theirs' | 'not_one' | null {
  const names = new Set(papers.map(nameIn));
  if (names.size < papers.length || !papers.every((paper) => fits(paper, reader))) {
    return 'not_theirs';
  }
  const counted = papers.filter(({ kind }) => kind !== 'roof');
  const versions = new Set(counted.map(({ versionId }) => versionId));
  return versions.has(null) || versions.size > 1 ? 'not_one' : null;
}

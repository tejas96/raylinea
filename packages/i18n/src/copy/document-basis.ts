import type { BasisLine } from '@raylinea/domain';
import type { MessageRef } from '../runtime';

/**
 * The two basis lines, fixed copy. The English is the canonical identity of each
 * line, a fixed text: an edit here is a change to the product's promise, never a tidy-up.
 * A translation keeps every clause — the confirming step included.
 * Which line a document carries is `basisLineOf`'s, in `@raylinea/domain`.
 */
export const BASIS_LINE_WORD: Record<BasisLine, MessageRef> = {
  'indicative-basis': /*i18n*/ {
    id: 'Indicative proposal. Generation and savings are estimated from system size and location. A site survey and shadow analysis will confirm the final figures.',
  },
  'remote-survey': /*i18n*/ {
    id: 'Roof measured from satellite imagery. A site visit will confirm dimensions, shading and electrical access.',
  },
};

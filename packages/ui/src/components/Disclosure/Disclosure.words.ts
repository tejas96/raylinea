import { createContext } from 'react';
import type { DisclosureWords } from './Disclosure.types';

/**
 * THE CONTEXT IS AUTHORED ONCE, here — the way
 * `ProvenanceWordsProvider` carries the label's words. It has NO default: the ruled lines are
 * `@raylinea/i18n`'s verbatim text, and an English fallback here would be a second copy of them.
 */
const DisclosureWordsContext = createContext<DisclosureWords | null>(null);

/** Mount once, beside `MarketProvider`, with words built from `@raylinea/i18n`. */
export const DisclosureWordsProvider = DisclosureWordsContext.Provider;

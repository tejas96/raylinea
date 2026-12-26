import type { TranslatedText } from '@raylinea/contracts';
import type { RuledDisclosure } from '@raylinea/domain';

/**
 * The words a disclosure prints, in the reader's language. The consumer builds them from
 * `@raylinea/i18n`'s `disclosureLead` / `disclosureLine` and mounts them once with
 * `DisclosureWordsProvider`; this package holds no line of its own.
 */
export interface DisclosureWords {
  /** The 700 lead clause. */
  lead: (kind: RuledDisclosure) => TranslatedText;
  /** The verbatim sentence. */
  line: (kind: RuledDisclosure) => TranslatedText;
}

import type { TranslatedText } from '@raylinea/contracts';
import type { LeadSource } from '@raylinea/domain';

/** `word` draws the glyph and the word; `glyph` draws the glyph alone, the word spoken. */
export type LeadSourceMarkForm = 'word' | 'glyph';

/**
 * Where an enquiry came from, shown wherever a lead is listed so triage sees it at a
 * glance: one glyph per source and its word. A source a newer server has learned draws the plain
 * dot under the word the caller gives it.
 */
export interface LeadSourceMarkProps {
  source: LeadSource | (string & {});
  /** The source's word, from `@raylinea/i18n` (`leadSourceWord`) — drawn, or spoken alone. */
  label: TranslatedText;
  form?: LeadSourceMarkForm;
}

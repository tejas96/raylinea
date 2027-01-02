import type { RichTextValue } from '../commerce/rich-text';
import type { CalendarDate } from '../format/holidays';
import { sameContent } from '../format/same-content';
import { calendarDayAfter, localDate } from '../format/zone';
import { PROPOSAL_VALIDITY_DAYS } from './vocabulary';

/**
 * The days a proposal's terms state: the platform's while they are its default terms
 * word for word in a language they can be filled in, and none for any other words, which no page
 * can read a number out of. The caller passes the default terms in the language the terms were
 * filled in — the api passes every launch language, so the reader's language plays no part.
 */
export function termsValidityDays(
  terms: RichTextValue,
  platformTerms: readonly RichTextValue[],
): number | null {
  return platformTerms.some((words) => sameContent(terms, words)) ? PROPOSAL_VALIDITY_DAYS : null;
}

/**
 * The last day that a version is valid: so many days after the day that its document says, which is the day in
 * the country's own zone (`FormatPack.timeZone`). `null` where its terms say no days.
 */
export function lastValidDayOf(
  made: number,
  validityDays: number | null,
  timeZone: string,
): CalendarDate | null {
  return validityDays === null ? null : calendarDayAfter(localDate(made, timeZone), validityDays);
}

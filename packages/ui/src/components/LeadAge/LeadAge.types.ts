import type { TranslatedText } from '@raylinea/contracts';

/**
 * Where a waiting lead stands against the 24-hour escalation: well inside it, in its
 * last quarter, or past it — when the owner has been told.
 */
export type LeadAgeStanding = 'fresh' | 'nearing' | 'past';

/** The age's words, built in `@raylinea/i18n` (`leadAgeWords`). */
export interface LeadAgeWords {
  /** How long it has waited, short — "40 min", "5 h", "2 d". */
  age: (elapsedMs: number) => TranslatedText;
  /** The same, as a screen reader says it — "Waiting 2 days, past 24 hours". */
  spoken: (elapsedMs: number) => TranslatedText;
}

/**
 * How long a lead has waited since it was captured: a triage row's age. Past 24 hours
 * it carries the warning glyph, so the escalation is visible before it fires; in the
 * last quarter before it, the clock turns to the warning ink.
 */
export interface LeadAgeProps {
  /** Wall-clock milliseconds since capture — the caller's clock, never a ticking interval. */
  elapsedMs: number;
  words: LeadAgeWords;
}

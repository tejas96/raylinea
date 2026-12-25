import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * The code's wind of the site's district, said one way by the card, its notes, Weather and the
 * engineer's list: every speed the code names there, and which one the app reads.
 */

const CODE_WIND = {
  name: /*i18n*/ { id: 'Code wind in this district' },
  said: /*i18n*/ { id: 'Code wind in this district: {wind}' },
  one: /*i18n*/ { id: 'Code wind in this district: {wind}.' },
  many: /*i18n*/ {
    id: 'Code wind in this district: {wind}. The app uses the highest; your engineer picks.',
  },
  uses: /*i18n*/ { id: 'The app uses the highest; your engineer picks.' },
  range: /*i18n*/ { id: '{low} to {high}' },
} as const;

/** The district's speeds in the reader's format: `high` with its unit, `low` its number, absent with one speed. */
export interface CodeWindFigures {
  readonly low?: string;
  readonly high: string;
}

/** "119 to 158 km/h". */
export const codeWindSpeeds = (t: T, { low, high }: CodeWindFigures): string =>
  low === undefined ? high : t(CODE_WIND.range, { low, high });

/** "Code wind in this district: 119 to 158 km/h. The app uses the highest; your engineer picks." */
export const codeWindSentence = (t: T, wind: CodeWindFigures): TranslatedText =>
  t(wind.low === undefined ? CODE_WIND.one : CODE_WIND.many, { wind: codeWindSpeeds(t, wind) });

export function studioCodeWindWords(t: T) {
  return {
    name: t(CODE_WIND.name),
    wind: (wind: CodeWindFigures) => codeWindSpeeds(t, wind),
    /** The sentence's first half alone, as a title. */
    said: (wind: CodeWindFigures) => t(CODE_WIND.said, { wind: codeWindSpeeds(t, wind) }),
    sentence: (wind: CodeWindFigures) => codeWindSentence(t, wind),
    /** The sentence's second half; `null` where the district has one speed. */
    uses: ({ low }: CodeWindFigures) => (low === undefined ? null : t(CODE_WIND.uses)),
  };
}

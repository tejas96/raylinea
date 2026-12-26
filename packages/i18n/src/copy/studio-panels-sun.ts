import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';

type T = Translator['t'];

/** Sun on each panel, and on the whole roof. */
const SUN = {
  tool: /*i18n*/ { id: 'Sun on each panel' },
  remove: /*i18n*/ { id: 'Remove panels in shade?' },
  roofTitle: /*i18n*/ { id: 'Sun on the whole roof' },
  roofLine: /*i18n*/ { id: 'What each place keeps of its sun in a year, with no panel on it.' },
  each: /*i18n*/ { id: 'Each panel' },
  roof: /*i18n*/ { id: 'Whole roof' },
  under: /*i18n*/ {
    id: '{count, plural, =0 {Every panel gets {limit} or more.} one {# of {all, number} panels gets less than {limit}.} other {# of {all, number} panels get less than {limit}.}}',
  },
  coming: /*i18n*/ { id: 'Working out the sun…' },
  failed: /*i18n*/ { id: 'The sun could not be worked out.' },
  below: /*i18n*/ { id: 'Below' },
  take: /*i18n*/ { id: 'Remove {count, number}' },
  said: /*i18n*/ { id: '{share} of its sun' },
  locked: /*i18n*/ {
    id: '{count, plural, one {# of them stands in a locked row, and stays.} other {# of them stand in locked rows, and stay.}}',
  },
} as const;

export function studioPanelsSunWords(t: T) {
  return {
    sunTool: t(SUN.tool),
    /** The card's title: it asks only while there are panels to take out. */
    sunTitle: (show: 'panels' | 'roof', takes: boolean): TranslatedText =>
      show === 'roof' ? t(SUN.roofTitle) : t(takes ? SUN.remove : SUN.tool),
    sunRoofLine: t(SUN.roofLine),
    sunShow: (show: 'panels' | 'roof') => t(show === 'roof' ? SUN.roof : SUN.each),
    sunUnder: (count: number, all: number, limit: string) => t(SUN.under, { count, all, limit }),
    sunWaits: (waits: 'coming' | 'failed') => t(SUN[waits]),
    sunBelow: t(SUN.below),
    /** Panels under the limit that *Remove* leaves: a person locked their row. */
    sunLocked: (count: number) => t(SUN.locked, { count }),
    sunTake: (count: number) => t(SUN.take, { count }),
    sunSaid: (share: string) => t(SUN.said, { share }),
  };
}

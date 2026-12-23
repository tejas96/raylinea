import type { SteelTapRefusal } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { tapRefusedOf } from './studio-steel-taps';

type T = Translator['t'];

/**
 * Rain in the weather view of the Structure step: the wettest day on these roofs,
 * the drains a person set, and how to set one by a tap on the floor. A figure comes in already in the
 * reader's format with its unit (mm), and a source's name as it is.
 */
const RAIN = {
  title: /*i18n*/ { id: 'Up to {mm} in one day' },
  litres: /*i18n*/ {
    id: '{roofs, plural, one {On this roof: about {litres} litres.} other {On these # roofs: about {litres} litres.}}',
  },
  drains: /*i18n*/ {
    id: '{count, plural, one {It runs to your drain.} other {It runs to your # drains.}}',
  },
  source: /*i18n*/ { id: '{source}, {station}, {day}.' },
  hour: /*i18n*/ { id: 'The worst hour: {mm}, about once in {years} years ({source}).' },
  noHour: /*i18n*/ {
    id: "The worst hour is not known from a free source. Your engineer uses the code's figure.",
  },
  noStation: /*i18n*/ { id: 'No station within {km} has measured rain.' },
  unknown: /*i18n*/ { id: 'The wettest day here is not known' },
  tapFirst: /*i18n*/ { id: 'Tap the floor to set a drain.' },
  tapMore: /*i18n*/ { id: 'Tap the floor to set another.' },
  full: /*i18n*/ {
    id: '{count, plural, one {A roof keeps at most # drain, and each roof here has it.} other {A roof keeps at most # drains, and each roof here has them.}}',
  },
} as const;

export function studioWeatherRainWords(t: T) {
  return {
    title: (mm: string) => t(RAIN.title, { mm }),
    litres: (roofs: number, litres: string) => t(RAIN.litres, { roofs, litres }),
    drains: (count: number) => t(RAIN.drains, { count }),
    /** How to set a drain: the first, or one more beside those set. */
    tap: (drains: number) => t(drains === 0 ? RAIN.tapFirst : RAIN.tapMore),
    /** Every slab here holds the most drains a roof keeps: no tap sets another. */
    full: (most: number) => t(RAIN.full, { count: most }),
    /** Why the last tap set no drain, as the floor's own drain taps say it. */
    refused: (refusal: SteelTapRefusal) => tapRefusedOf(t, 'drains', refusal),
    source: (source: string, station: string, day: string) =>
      t(RAIN.source, { source, station, day }),
    hour: (mm: string, years: number, source: string) => t(RAIN.hour, { mm, years, source }),
    noHour: t(RAIN.noHour),
    noStation: (km: string) => t(RAIN.noStation, { km }),
    unknown: t(RAIN.unknown),
  };
}

import type { TranslatedText } from '@raylinea/contracts';
import type { CustomerLossName, PrintedLosses } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { YEAR_LIST, YEAR_LOSS } from './studio-energy';

/** Where the sun's energy goes, in the customer's voice: the studio's own words, and one for each few of its losses. */
const LOSS: Readonly<Record<CustomerLossName, MessageRef>> = {
  angle: YEAR_LOSS.angle,
  heat: /*i18n*/ { id: 'Heat' },
  shade: YEAR_LOSS.shade,
  dust: YEAR_LOSS.dust,
  cables: /*i18n*/ { id: 'DC and AC cable' },
  inverter: YEAR_LOSS.inverter,
  limit: YEAR_LOSS.limit,
  other: /*i18n*/ { id: 'Other losses' },
};

const NOTE = {
  weather: /*i18n*/ {
    id: 'Sun: the weather of {from} to {to} at your house. It is an estimate, not a promise.',
  },
  estimate: /*i18n*/ { id: 'It is an estimate, not a promise.' },
} as const;

function noteOf(t: Translator['t'], years: PrintedLosses['years']): TranslatedText {
  if (years === null) return t(NOTE.estimate);
  return t(NOTE.weather, { from: String(years.from), to: String(years.to) });
}

export function proposalLossesWords(t: Translator['t']) {
  return {
    title: t(YEAR_LIST.goes),
    start: ({ sunOnPanels }: Pick<PrintedLosses, 'sunOnPanels'>) =>
      sunOnPanels === null ? t(YEAR_LIST.bare) : t(YEAR_LIST.sun, { count: sunOnPanels }),
    loss: (name: CustomerLossName) => t(LOSS[name]),
    get: t(YEAR_LIST.get),
    /** Under the list: what it was worked out on, and what it is. */
    note: ({ years }: Pick<PrintedLosses, 'years'>) => noteOf(t, years),
  };
}

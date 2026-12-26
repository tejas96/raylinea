import type { TranslatedText } from '@raylinea/contracts';
import type { WiringCheck } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import type { WiringFigures } from './studio-wiring-figures';

type T = Translator['t'];
type Small = WiringCheck & { readonly kind: 'small' };

/** *Checks*: whether a small inverter under a panel takes that panel. */
const SMALL = {
  both: /*i18n*/ {
    id: 'Small inverter: panel {cold} of {most}, short circuit {short} of {mostShort}',
  },
  volts: /*i18n*/ { id: 'Small inverter: panel {cold} of {most}' },
  short: /*i18n*/ { id: 'Small inverter: short circuit {short} of {mostShort}' },
  unsaid: /*i18n*/ { id: 'Small inverter: does it take this panel?' },
  unsaidWhy: /*i18n*/ { id: 'Its datasheet does not say it. Ask its maker' },
  noVolts: /*i18n*/ { id: 'Its datasheet does not say how many volts it takes. Ask its maker' },
  noShort: /*i18n*/ {
    id: 'Its datasheet does not say what it takes in a short circuit. Ask its maker',
  },
} as const;

/** Why a panel does not suit it. */
const OVER: Readonly<Record<NonNullable<Small['over']>, MessageRef>> = {
  volts: /*i18n*/ { id: 'This panel gives more volts than it takes' },
  short: /*i18n*/ { id: 'This panel gives more than it takes in a short circuit' },
  power: /*i18n*/ { id: 'It is not made for the power of this panel' },
};

/** The panel to look at first on small inverters; `sheet`: the words for a number of the datasheet. */
export function smallSaid(
  t: T,
  { coldV, shortA, mostV, mostShortA, over }: Small,
  say: WiringFigures,
  sheet: TranslatedText,
): { readonly title: TranslatedText; readonly line: TranslatedText } {
  const said = (title: TranslatedText, line: TranslatedText) => ({
    title,
    line: over === null ? line : t(OVER[over]),
  });
  if (mostV === null && mostShortA === null) return said(t(SMALL.unsaid), t(SMALL.unsaidWhy));
  const volts = (value: number) => `${say.number(value)} V`;
  const short = { short: say.amps(shortA), mostShort: say.amps(mostShortA ?? 0) };
  if (mostV === null) return said(t(SMALL.short, short), t(SMALL.noVolts));
  const cold = { cold: volts(coldV), most: volts(mostV) };
  return mostShortA === null
    ? said(t(SMALL.volts, cold), t(SMALL.noShort))
    : said(t(SMALL.both, { ...cold, ...short }), sheet);
}

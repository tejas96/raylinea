import type { DesignPriceWaitWire, DesignTakenWire, TranslatedText } from '@raylinea/contracts';
import type {
  DesignCardShown,
  DesignPartShown,
  DesignPriceShown,
  MinorUnits,
} from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import { housePictureWords } from './house-pictures';

type T = Translator['t'];

/** What the customer reads of a design: nobody builds it before an engineer looked at it. */
export const ENGINEER_CHECKS = /*i18n*/ { id: 'An engineer checks this design before we build.' };

/** What a proposal takes from a design, by name: the studio's before and after, and the builder's card. */
export const DESIGN_FACT: Readonly<Record<keyof DesignTakenWire, MessageRef>> = {
  capacityKw: /*i18n*/ { id: 'Size' },
  systemType: /*i18n*/ { id: 'System type' },
  panels: /*i18n*/ { id: 'Panels' },
  inverters: /*i18n*/ { id: 'Inverters' },
  batteryKwh: /*i18n*/ { id: 'Battery' },
  yearlyKwh: /*i18n*/ { id: 'Energy in a year' },
  yearlyFallPercent: /*i18n*/ { id: 'Fall each later year' },
  extras: /*i18n*/ { id: 'Extras' },
  price: /*i18n*/ { id: 'Price' },
  batteryPrice: /*i18n*/ { id: 'Battery price' },
};

const COUNTED = 'rates_missing';
const WAITS: Readonly<Record<string, MessageRef>> = {
  [COUNTED]: /*i18n*/ {
    id: '{count, plural, one {We cannot work it out: # rate is missing in the BOM.} other {We cannot work it out: # rates are missing in the BOM.}}',
  },
  unfinished: /*i18n*/ { id: 'We cannot work it out: the design is not finished.' },
  too_large: /*i18n*/ { id: 'We cannot work it out: the sum is too large.' },
};
const WAITS_OTHER = /*i18n*/ { id: 'We cannot work it out.' };

const CARD = {
  from: /*i18n*/ { id: 'From your design, version {version}' },
  changed: /*i18n*/ { id: 'The design changed since' },
  shares: /*i18n*/ { id: 'This proposal is from version {version}.' },
  open: /*i18n*/ { id: 'Open the design' },
  size: /*i18n*/ { id: 'System size' },
  asDesigned: /*i18n*/ { id: 'As in the design' },
  ownSize: /*i18n*/ { id: '{size}, the design has {designed}' },
  ownSizeWhy: /*i18n*/ {
    id: 'With another size, the energy comes from the place and not from the design.',
  },
  priceSame: /*i18n*/ { id: 'From the BOM and your company’s margin.' },
  priceOther: /*i18n*/ { id: 'From the BOM it is {amount}.' },
  use: /*i18n*/ { id: 'Use it' },
  bom: /*i18n*/ { id: 'Open the BOM' },
} as const;

/** Why a design gives its proposal no price. A reason this app does not know is none it can name. */
export const designPriceWaits =
  (t: T) =>
  ({ why, lines }: DesignPriceWaitWire): TranslatedText =>
    // How many is a fact of its own: a reason that counts, sent with no count, is not said as none.
    t((why !== COUNTED || lines !== null ? WAITS[why] : undefined) ?? WAITS_OTHER, {
      count: lines ?? 0,
    });

/** *Share* of a proposal whose design changed: it goes out as it is, and the way to the design stands beside it. */
export const designChangedNoticeWords = (t: T, { version }: { readonly version: number }) => ({
  title: t(CARD.changed),
  line: t(CARD.shares, { version }),
  open: t(CARD.open),
});

interface CardFormat {
  readonly number: (value: number) => string;
  readonly withUnit: (value: number, unit: string) => string;
  readonly amount: (amount: MinorUnits) => string;
}

export interface DesignFactRow {
  readonly key: string;
  readonly label: TranslatedText;
  /** What it is, by name. */
  readonly line?: TranslatedText;
  readonly value: TranslatedText;
}

const times = (count: number, what: string) => `${count} × ${what}`;

/** One model: its name, and "40 × 585 W". Several: how many of each, and how many in all. */
function partRow(
  key: 'panels' | 'inverters' | 'batteryKwh',
  parts: readonly DesignPartShown[],
  unit: string,
  { t, format }: { readonly t: T; readonly format: CardFormat },
): readonly DesignFactRow[] {
  const [only, ...more] = parts;
  if (only === undefined) return [];
  const label = t(DESIGN_FACT[key]);
  if (more.length > 0) {
    const each = parts.map(({ brand, count }) => (count === null ? brand : times(count, brand)));
    const all = parts.reduce((sum, { count }) => sum + (count ?? 0), 0);
    return [{ key, label, line: assembled(each.join(', ')), value: assembled(format.number(all)) }];
  }
  const { brand, count, size } = only;
  const each = size === null ? null : format.withUnit(size, unit);
  const one = count === null || (count === 1 && each !== null);
  const value = one ? (each ?? '') : each === null ? format.number(count) : times(count, each);
  return [{ key, label, line: assembled(brand), value: assembled(value) }];
}

function priceSaid(t: T, price: DesignPriceShown | null, format: CardFormat) {
  if (price === null) return null;
  if (price.kind === 'same') return { kind: price.kind, line: t(CARD.priceSame) };
  if (price.kind === 'waits') {
    return { kind: price.kind, line: designPriceWaits(t)(price.waits), act: t(CARD.bom) };
  }
  const line = t(CARD.priceOther, { amount: format.amount(price.amount) });
  return { kind: price.kind, line, act: t(CARD.use) };
}

/** Step 3's card of the design: what the proposal has from it, and how the price stands beside its BOM. */
export function proposalDesignCardWords(t: T, design: DesignCardShown, format: CardFormat) {
  const { capacityKw, standsKw, yearlyKwh, extras } = design;
  const designed = format.withUnit(capacityKw, 'kW');
  const own = standsKw !== capacityKw;
  const words = { t, format };
  const rows: readonly DesignFactRow[] = [
    { key: 'size', label: t(CARD.size), value: assembled(designed) },
    ...partRow('panels', design.panels, 'W', words),
    ...partRow('inverters', design.inverters, 'kW', words),
    ...partRow('batteryKwh', design.batteries, 'kWh', words),
    ...(yearlyKwh === null
      ? []
      : [
          {
            key: 'year',
            label: t(DESIGN_FACT.yearlyKwh),
            value: assembled(format.withUnit(yearlyKwh, 'kWh')),
          },
        ]),
    ...(extras.length === 0
      ? []
      : [
          {
            key: 'extras',
            label: t(DESIGN_FACT.extras),
            line: assembled(extras.join(', ')),
            value: assembled(format.number(extras.length)),
          },
        ]),
  ];
  return {
    title: t(CARD.from, { version: design.version }),
    house: housePictureWords(t),
    ...(design.changed ? { changed: t(CARD.changed) } : {}),
    open: t(CARD.open),
    rows,
    size: t(CARD.size),
    /** The size a person may still change: said beside the design's own. */
    sizeValue: own
      ? t(CARD.ownSize, {
          size: standsKw === null ? '–' : format.withUnit(standsKw, 'kW'),
          designed,
        })
      : t(CARD.asDesigned),
    sizeWhy: t(CARD.ownSizeWhy),
    price: priceSaid(t, design.price, format),
    batteryPrice: priceSaid(t, design.batteryPrice, format),
  };
}
export type ProposalDesignCardWords = ReturnType<typeof proposalDesignCardWords>;

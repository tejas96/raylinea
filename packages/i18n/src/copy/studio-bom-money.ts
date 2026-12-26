import type { TranslatedText } from '@raylinea/contracts';
import type { CountedStep } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import { bomUnitSaid } from './studio-bom-items';

type T = Translator['t'];

/**
 * What the BOM costs to buy. The tax goes by the market's own name, given with each figure; an amount
 * arrives as it is printed.
 */

const LIST = {
  rate: /*i18n*/ { id: 'Rate' },
  amount: /*i18n*/ { id: 'Amount' },
  total: /*i18n*/ { id: 'Total' },
  addRate: /*i18n*/ { id: 'Add rate' },
  addRates: /*i18n*/ { id: 'Add rates' },
  once: /*i18n*/ { id: 'Add your rates once.' },
  next: /*i18n*/ { id: 'The next design has them already.' },
  free: /*i18n*/ { id: 'Free' },
  bos: /*i18n*/ { id: 'Balance of system (BOS)' },
  bosWhat: /*i18n*/ { id: 'All except panels, inverters and services' },
  subtotal: /*i18n*/ { id: 'Subtotal' },
  grand: /*i18n*/ { id: 'Grand total' },
  changes: /*i18n*/ { id: 'Your changes' },
  noTotal: /*i18n*/ { id: 'No total yet' },
  asking: /*i18n*/ { id: 'Working out the prices…' },
  offline: /*i18n*/ { id: 'Prices need the internet' },
  failed: /*i18n*/ { id: 'Could not get the prices' },
  tooLarge: /*i18n*/ { id: 'The total is too large. Look for a rate that is too high.' },
  notUndone: /*i18n*/ { id: 'Undo does not change a rate' },
} as const;

const COUNTED = {
  missing: /*i18n*/ { id: '{count, plural, one {# rate missing} other {# rates missing}}' },
  unsaved: /*i18n*/ { id: '{count, plural, one {# rate not saved} other {# rates not saved}}' },
  taxMissing: /*i18n*/ {
    id: '{count, plural, one {{tax} missing on # item} other {{tax} missing on # items}}',
  },
} as const;

const CARD = {
  perPiece: /*i18n*/ { id: 'Rate per piece' },
  per: /*i18n*/ { id: 'Rate per {unit}' },
  each: /*i18n*/ { id: '{rate} a {unit}' },
  yours: /*i18n*/ { id: 'Your saved rate' },
  other: /*i18n*/ { id: 'Saved rate is {rate}.' },
  useIt: /*i18n*/ { id: 'Use it' },
  keepMine: /*i18n*/ { id: 'Keep mine' },
  keep: /*i18n*/ { id: 'Save for all designs without their own rate' },
  nextRate: /*i18n*/ { id: 'Next rate' },
  otherTax: /*i18n*/ { id: 'Other {tax}' },
  askTax: /*i18n*/ { id: '{tax}: ask your tax person' },
  supplier: /*i18n*/ { id: 'Supplier' },
  usedNames: /*i18n*/ { id: 'Names used before' },
  offline: /*i18n*/ { id: 'No connection. This is not saved yet.' },
  failed: /*i18n*/ { id: 'This is not saved yet.' },
  refused: /*i18n*/ { id: 'Not saved. This design takes no change now.' },
  noRoom: /*i18n*/ {
    id: 'Saved for this design only. Your price book is full: remove a rate there first.',
  },
  every: /*i18n*/ { id: 'Add it to all new designs' },
  everyFailed: /*i18n*/ { id: 'The list for new designs is not saved.' },
  everyFull: /*i18n*/ { id: 'New designs have as many items as they can hold.' },
  everyUnread: /*i18n*/ { id: 'Could not get the list for new designs.' },
} as const;

/** What was done to it first; without a name where nobody knows who, for it may be this person on another device. */
const CHANGED: Readonly<Record<'saved' | 'gone', { by: MessageRef; some: MessageRef }>> = {
  saved: {
    by: /*i18n*/ { id: '{name} saved {value}.' },
    some: /*i18n*/ { id: '{value} was saved in the meantime.' },
  },
  gone: {
    by: /*i18n*/ { id: '{name} took it away.' },
    some: /*i18n*/ { id: 'It was taken away in the meantime.' },
  },
};

/** What the sum has not, while the step that gives it is not done. */
const WITHOUT: Readonly<Record<CountedStep, MessageRef>> = {
  structure: /*i18n*/ { id: 'Without the mounting structure' },
  wiring: /*i18n*/ { id: 'Without the inverter and the cables' },
};

/** The words of a version of the price book that a rate of steel typed in the BOM makes. */
const BOOK = {
  rate: /*i18n*/ { id: 'Steel' },
  note: /*i18n*/ { id: 'Steel rate typed in a BOM' },
} as const;

/** The words of the BOM's money, a part of the BOM's own (`studio-bom.ts`). */
export function studioBomMoneyWords(t: T) {
  const all = <Key extends string>(from: Readonly<Record<Key, MessageRef>>) =>
    Object.fromEntries(
      Object.entries<MessageRef>(from).map(([key, message]) => [key, t(message)]),
    ) as Record<Key, TranslatedText>;
  const { per, each, other, otherTax, askTax, perPiece, ...card } = CARD;
  return {
    ...all(LIST),
    missing: (count: number) => t(COUNTED.missing, { count }),
    unsaved: (count: number) => t(COUNTED.unsaved, { count }),
    taxMissing: (count: number, tax: string) => t(COUNTED.taxMissing, { count, tax }),
    /** "GST 5 %". */
    taxOf: (tax: string, percent: string): TranslatedText => assembled(`${tax} ${percent}`),
    /** The tax's own name in the market, or its figure. */
    asPrinted: (said: string): TranslatedText => assembled(said),
    without: (step: CountedStep) => t(WITHOUT[step]),
    /** Short facts said as one line: under the sum, its name and what it has not. */
    joined: (said: readonly TranslatedText[]): TranslatedText => assembled(said.join('. ')),
    /** "₹100 a kg", where the line is counted in bars. */
    each: (rate: string, unit: string) => t(each, { rate, unit: bomUnitSaid(t, unit, 1) }),
    card: {
      ...all(card),
      per: (unit: string) =>
        unit === 'nos' ? t(perPiece) : t(per, { unit: bomUnitSaid(t, unit, 1) }),
      saved: (rate: string) => t(other, { rate }),
      otherTax: (tax: string) => t(otherTax, { tax }),
      /** `taxed`: "GST 5 %". */
      askTax: (taxed: string) => t(askTax, { tax: taxed }),
      /** `value`: as the field prints it; `null`, they took it away. */
      changed: (by: string | null, value: string | null) => {
        const { by: named, some } = CHANGED[value === null ? 'gone' : 'saved'];
        const said = value === null ? {} : { value };
        return by === null ? t(some, said) : t(named, { ...said, name: by });
      },
    },
    book: { rate: t(BOOK.rate), note: t(BOOK.note) },
  };
}

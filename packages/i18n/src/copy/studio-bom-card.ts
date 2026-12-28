import type { TranslatedText } from '@raylinea/contracts';
import type { BomLabel, CableMetal, StudioStep } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import { bomUnitSaid } from './studio-bom-items';
import type { BomFigures } from './studio-bom-spec';
import { STEP_NAME } from './studio-step-names';

type T = Translator['t'];

/**
 * What a person changes in the BOM: the labels on a line, its card, and an item of their own. It says "by
 * hand", never "by you": a second person opens the same design.
 */

const LABEL = {
  added: /*i18n*/ { id: 'Added' },
  extra: /*i18n*/ { id: '+ {amount} extra' },
  fewer: /*i18n*/ { id: '{amount} fewer than the design' },
  size: /*i18n*/ { id: 'Drawings show {size}' },
  metal: /*i18n*/ { id: 'Drawings show steel' },
  moved: /*i18n*/ { id: 'Design was {was}, is {is}' },
  gone: /*i18n*/ { id: 'Not in the design now' },
  again: /*i18n*/ { id: 'The design has it again' },
  off: /*i18n*/ { id: 'Not in the total' },
} as const;

const LIST = {
  byHand: /*i18n*/ { id: '{count} changed by hand' },
  all: /*i18n*/ { id: 'Show all {count}' },
  optional: /*i18n*/ { id: 'Optional' },
  include: /*i18n*/ { id: 'Order {item}' },
  addTo: /*i18n*/ { id: 'Add an item to {group}' },
  undone: /*i18n*/ { id: 'Took back: {items}' },
  undoneIn: /*i18n*/ { id: 'Took back the last change in {step}' },
  more: /*i18n*/ { id: '{item} and {count} more' },
  full: /*i18n*/ { id: 'This BOM is full of changes. Take one back first.' },
  redrawn: /*i18n*/ {
    id: '{count, plural, =0 {The drawings changed. No other item did.} one {The drawings changed, and # item} other {The drawings changed, and # items}}',
  },
} as const;

const CARD = {
  order: /*i18n*/ { id: 'Order qty' },
  design: /*i18n*/ { id: 'Design {amount}' },
  sum: /*i18n*/ { id: 'Design {amount} + {wastage} wastage' },
  cutList: /*i18n*/ { id: 'The cutting list holds the wastage.' },
  use: /*i18n*/ { id: 'Use {amount}' },
  keep: /*i18n*/ { id: 'Keep {amount}' },
  moved: /*i18n*/ { id: 'The design changed after the order was typed.' },
  from: /*i18n*/ { id: 'From the design' },
  was: /*i18n*/ { id: 'It was {amount}' },
  extra: /*i18n*/ { id: 'Extra, by hand' },
  fewer: /*i18n*/ { id: 'Fewer, by hand' },
  stays: /*i18n*/ { id: 'It stays as typed' },
  ordered: /*i18n*/ { id: 'Order' },
  sameBlack: /*i18n*/ { id: 'Same for the black cable' },
  sameRed: /*i18n*/ { id: 'Same for the red cable' },
  size: /*i18n*/ { id: 'Size' },
  other: /*i18n*/ { id: 'Other' },
  shown: /*i18n*/ { id: 'The drawings show {what}.' },
  follow: /*i18n*/ { id: 'Lugs and conduit follow the drawings.' },
  draw: /*i18n*/ { id: 'Change the drawings too' },
  changeIn: /*i18n*/ { id: 'Change it in {step}' },
  metal: /*i18n*/ { id: 'Metal' },
  steel: /*i18n*/ { id: 'Steel' },
  aluminium: /*i18n*/ { id: 'Aluminium' },
  metalWhy: /*i18n*/ {
    id: 'The drawings show steel. We did not check it in aluminium. Ask your engineer.',
  },
  wastage: /*i18n*/ { id: 'Wastage' },
  kgEach: /*i18n*/ { id: 'Weight per bar' },
  make: /*i18n*/ { id: 'Make' },
  unit: /*i18n*/ { id: 'Unit' },
  unitTyped: /*i18n*/ { id: 'Type the unit' },
  holds: /*i18n*/ { id: '1 {unit} is' },
  left: /*i18n*/ { id: '{packs} = {held}, {left} left over' },
  even: /*i18n*/ { id: '{packs} = {held}' },
  group: /*i18n*/ { id: 'Group' },
  name: /*i18n*/ { id: 'Name' },
  nameNeeded: /*i18n*/ { id: 'Type a name' },
  spec: /*i18n*/ { id: 'Specification' },
  note: /*i18n*/ { id: 'Note' },
  told: /*i18n*/ { id: 'Show it in the proposal' },
  remove: /*i18n*/ { id: 'Remove' },
  putBack: /*i18n*/ { id: 'Put it back' },
  done: /*i18n*/ { id: 'Done' },
  goneWhy: /*i18n*/ { id: 'The design no longer needs it.' },
  keepIt: /*i18n*/ { id: 'Keep it' },
} as const;

const ADD = {
  title: /*i18n*/ { id: 'Add an item' },
  why: /*i18n*/ { id: 'It is not in the design, so no drawing shows it.' },
  there: /*i18n*/ { id: 'Already in the list' },
  addTo: /*i18n*/ { id: 'Add to it' },
  cancel: /*i18n*/ { id: 'Cancel' },
  add: /*i18n*/ { id: 'Add' },
} as const;

const METAL_SIGN: Readonly<Record<CableMetal, string>> = { copper: 'Cu', aluminium: 'Al' };

/** Blue is a free choice; yellow, the BOM and the drawings differ; grey, it is not bought. */
export type BomLabelTone = 'info' | 'warning' | 'neutral';
const TONE: Readonly<Record<BomLabel['kind'], BomLabelTone>> = {
  added: 'info',
  extra: 'info',
  fewer: 'warning',
  size: 'warning',
  metal: 'warning',
  model: 'warning',
  moved: 'warning',
  gone: 'warning',
  again: 'warning',
  off: 'neutral',
};

/** The words of what a person changes in the BOM, a part of the BOM's own (`studio-bom.ts`). */
export function studioBomChangeWords(t: T) {
  const all = <Key extends string>(from: Readonly<Record<Key, MessageRef>>) =>
    Object.fromEntries(
      Object.entries<MessageRef>(from).map(([key, message]) => [key, t(message)]),
    ) as Record<Key, TranslatedText>;
  /** "30 m", "12 bars"; pieces have no word: "4". */
  const amount = (count: number, unit: string, say: BomFigures): TranslatedText =>
    assembled(
      unit === 'nos' ? say.number(count) : `${say.number(count)} ${bomUnitSaid(t, unit, count)}`,
    );
  const label = (of: BomLabel, say: BomFigures): TranslatedText => {
    switch (of.kind) {
      case 'extra':
      case 'fewer':
        return t(LABEL[of.kind], { amount: amount(of.by, of.unit, say) });
      case 'size':
      case 'model':
        return t(LABEL.size, { size: of.drawn });
      case 'moved':
        return t(LABEL.moved, {
          was: amount(of.was, of.unit, say),
          is: amount(of.is, of.unit, say),
        });
      default:
        return t(LABEL[of.kind]);
    }
  };
  const { byHand, all: showAll, include, addTo, undone, undoneIn, more, redrawn } = LIST;
  const { design, sum, use, keep, was, shown, changeIn, holds, left, even, ...plain } = CARD;
  /** "6 mm²"; `metal`: where the sizes beside it are not all of one metal, by its sign as on the cable. */
  const mm2 = (size: number, metal: CableMetal | null, say: BomFigures): TranslatedText =>
    assembled(
      [`${say.number(size)} mm²`, metal === null ? null : METAL_SIGN[metal]]
        .filter((each) => each !== null)
        .join(' '),
    );
  return {
    amount,
    mm2,
    label: (of: BomLabel, say: BomFigures) => ({ said: label(of, say), tone: TONE[of.kind] }),
    byHand: (count: number) => t(byHand, { count }),
    showAll: (count: number) => t(showAll, { count }),
    optional: t(LIST.optional),
    full: t(LIST.full),
    /** The tick of a line, for a screen reader. */
    include: (item: string) => t(include, { item }),
    addTo: (group: string) => t(addTo, { group }),
    redrawn: (count: number) => t(redrawn, { count }),
    /** What an Undo took back: the first item as the list calls it, and how many more. */
    undone: (items: readonly string[], step: StudioStep): TranslatedText => {
      const [first, ...others] = items;
      if (first === undefined) return t(undoneIn, { step: t(STEP_NAME[step]) });
      return t(undone, {
        items: others.length === 0 ? first : t(more, { item: first, count: others.length }),
      });
    },
    card: {
      ...all(plain),
      design: (said: string) => t(design, { amount: said }),
      sum: (said: string, wastage: string) => t(sum, { amount: said, wastage }),
      use: (said: string) => t(use, { amount: said }),
      keep: (said: string) => t(keep, { amount: said }),
      was: (said: string) => t(was, { amount: said }),
      shown: (what: string) => t(shown, { what }),
      changeIn: (step: StudioStep) => t(changeIn, { step: t(STEP_NAME[step]) }),
      holds: (unit: string) => t(holds, { unit }),
      /** "2 rolls = 200 m, 83 m left over". */
      held: (packs: string, held: string, over: string | null) =>
        over === null ? t(even, { packs, held }) : t(left, { packs, held, left: over }),
    },
    add: all(ADD),
  };
}

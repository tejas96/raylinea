import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { sentencesOf } from './list-of';

type T = Translator['t'];

/** Every inverter of the catalog on this roof: what each would carry, or why it cannot. */
const MODELS = {
  title: /*i18n*/ { id: 'Inverters' },
  one: /*i18n*/ { id: 'Change inverter {nth}' },
  inUse: /*i18n*/ { id: 'In use' },
  picked: /*i18n*/ { id: 'Picked' },
  takesAll: /*i18n*/ { id: '{count, plural, one {Takes the # panel} other {Takes all # panels}}' },
  each: /*i18n*/ { id: '{count, plural, one {# panel each} other {# panels each}}' },
  eachSpan: /*i18n*/ { id: '{from, number} to {to, number} panels each' },
  onIt: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  others: /*i18n*/ {
    id: '{count, plural, one {The others get # panel each} other {The others get # panels each}}',
  },
  othersSpan: /*i18n*/ { id: 'The others get {from, number} to {to, number} panels each' },
  other: /*i18n*/ {
    id: '{count, plural, one {The other gets # panel} other {The other gets # panels}}',
  },
  big: /*i18n*/ { id: 'Bigger than this roof needs' },
  full: /*i18n*/ { id: 'A bit small for this roof' },
  most: /*i18n*/ {
    id: '{count, plural, one {Takes # panel at most. You have {all, number}} other {Takes # panels at most. You have {all, number}}}',
  },
  small: /*i18n*/ { id: 'Too small for this roof' },
  over: /*i18n*/ { id: 'More panels than its datasheet allows' },
  tooFew: /*i18n*/ { id: 'Too few panels to start it' },
  noLength: /*i18n*/ { id: 'No string length works on it here' },
  shortOver: /*i18n*/ { id: 'This panel is too strong for its inputs' },
  shortGuess: /*i18n*/ { id: 'We guess that this panel is too strong for its inputs' },
  othersUnfit: /*i18n*/ {
    id: 'Another inverter here does not take this panel. Change all of them',
  },
  three: /*i18n*/ { id: 'It is 3-phase. This meter is 1-phase' },
  single: /*i18n*/ { id: 'It is 1-phase. This site needs 3-phase' },
  volts: /*i18n*/ { id: 'It gives other volts than the street' },
  noGrid: /*i18n*/ { id: 'It works only where there is a meter' },
  noSheet: /*i18n*/ { id: 'Its datasheet has no strings to join' },
  outOfStock: /*i18n*/ { id: 'Out of stock' },
  discontinued: /*i18n*/ { id: 'No longer made' },
  add: /*i18n*/ { id: 'Add your own' },
  failed: /*i18n*/ { id: 'We could not read your catalog' },
  failedWhy: /*i18n*/ { id: 'Your wiring is as it was. Check the connection and try again.' },
} as const;

/** Why a model is not for this roof. */
const WHY = {
  three_phase: MODELS.three,
  one_phase: MODELS.single,
  other_volts: MODELS.volts,
  no_box: MODELS.noSheet,
  no_sheet: MODELS.noSheet,
  needs_grid: MODELS.noGrid,
  no_length: MODELS.noLength,
  short_over: MODELS.shortOver,
  short_guess: MODELS.shortGuess,
  others_unfit: MODELS.othersUnfit,
  too_few: MODELS.tooFew,
  too_many: MODELS.small,
} as const;

/** The fewest and the most: one number where both are the same. */
type Span = readonly [number, number];

export function studioWiringModelsWords(t: T) {
  const each = ([from, to]: Span): TranslatedText =>
    from === to ? t(MODELS.each, { count: to }) : t(MODELS.eachSpan, { from, to });
  return {
    title: t(MODELS.title),
    /** "Change inverter 2": one of several. */
    one: (nth: number) => t(MODELS.one, { nth }),
    inUse: t(MODELS.inUse),
    picked: t(MODELS.picked),
    takesAll: (count: number) => t(MODELS.takesAll, { count }),
    each,
    onIt: (count: number) => t(MODELS.onIt, { count }),
    /** What the others hold once one of several changes. */
    others: ([from, to]: Span, count: number): TranslatedText => {
      if (count === 1) return t(MODELS.other, { count: to });
      return from === to ? t(MODELS.others, { count: to }) : t(MODELS.othersSpan, { from, to });
    },
    /** What the size is for this roof, after what each would carry; nothing where it is right. */
    sized: (line: TranslatedText, load: 'right' | 'big' | 'full'): TranslatedText =>
      load === 'right' ? line : sentencesOf(t, line, t(MODELS[load])),
    /** "15 panels. The others get 5 panels each": one of several, and what that does to the rest. */
    both: (own: TranslatedText, rest: TranslatedText): TranslatedText => sentencesOf(t, own, rest),
    /** "Takes 38 panels at most. You have 40". */
    most: (count: number, all: number) => t(MODELS.most, { count, all }),
    over: t(MODELS.over),
    /** The model before the line, where two rows have the same brand and size. */
    model: (model: string, line: TranslatedText): TranslatedText => assembled(`${model} · ${line}`),
    why: (why: keyof typeof WHY) => t(WHY[why]),
    stock: (stock: 'out_of_stock' | 'discontinued') =>
      t(stock === 'out_of_stock' ? MODELS.outOfStock : MODELS.discontinued),
    add: t(MODELS.add),
    failed: t(MODELS.failed),
    failedWhy: t(MODELS.failedWhy),
  };
}

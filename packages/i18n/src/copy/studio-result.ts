import type { TranslatedText } from '@raylinea/contracts';
import { type CountedStep, FIGURE_SLOT, type StudioStep } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { wordsAroundFigure } from './assembled';
import { STEP_NAME } from './studio-step-names';

type T = Translator['t'];

/**
 * The Result step: how big the design is, what it gives in a year, what the customer sees of it, and the one
 * line that says what is not done. In front of a customer: no fault, no price and no kilo.
 */
const RESULT = {
  panels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  year: /*i18n*/ { id: '{figure} kWh a year' },
  coming: /*i18n*/ { id: 'Working out the kWh' },
  unknown: /*i18n*/ { id: 'The sun of this place is not known' },
  offline: /*i18n*/ { id: 'The kWh need the internet' },
  yearFailed: /*i18n*/ { id: 'We could not get the kWh' },
  none: /*i18n*/ { id: 'No panels yet' },
  noneWhy: /*i18n*/ { id: 'The result comes from your panels' },
  goTo: /*i18n*/ { id: 'Go to {step}' },
  tools: /*i18n*/ { id: 'Result tools' },
} as const;

const CUSTOMER = {
  show: /*i18n*/ { id: 'Show the customer' },
  title: /*i18n*/ { id: 'Your solar roof' },
  about: /*i18n*/ { id: 'about {figure}' },
  draft: /*i18n*/ { id: 'Draft. An engineer checks it before we build.' },
  signed: /*i18n*/ { id: 'An engineer signed this design.' },
  unfit: /*i18n*/ {
    id: '{count, plural, one {The customer would see it.} other {The customer would see them.}}',
  },
  anyway: /*i18n*/ { id: 'Show anyway' },
} as const;

const NOTE = {
  faults: /*i18n*/ { id: '{count, plural, one {# fault in {step}} other {# faults in {step}}}' },
  toCheck: /*i18n*/ { id: '{count, number} to check in {step}' },
  notDone: /*i18n*/ { id: 'The {step} step is not done.' },
  notDoneBoth: /*i18n*/ { id: 'The {first} and {second} steps are not done.' },
  noMeter: /*i18n*/ { id: 'No meter: power that is not used or stored is lost.' },
  unfit: /*i18n*/ {
    id: '{count, plural, one {# panel no longer fits.} other {# panels no longer fit.}}',
  },
  hold: /*i18n*/ {
    id: '{count, plural, one {# row is held in a way its roof cannot take} other {# rows are held in a way their roof cannot take}}',
  },
  counted: /*i18n*/ {
    id: '{count, plural, one {This list still counts it.} other {This list still counts them.}}',
  },
} as const;

/** What the BOM leaves out while a step is not done. */
const MISSING: Readonly<Record<CountedStep, MessageRef>> = {
  structure: /*i18n*/ { id: 'Steel, blocks and bolts are not in this list.' },
  wiring: /*i18n*/ { id: 'Cables, boards and earthing are not in this list.' },
};
const FAILED: Readonly<Record<CountedStep, MessageRef>> = {
  structure: /*i18n*/ { id: 'We could not count the steel' },
  wiring: /*i18n*/ { id: 'We could not count the cables' },
};

/** The Result step's words, a group of the studio canvas's. */
export function studioResultWords(t: T) {
  const step = (which: StudioStep) => t(STEP_NAME[which]);
  return {
    panels: (count: number) => t(RESULT.panels, { count }),
    /** "kWh a year": the words of the year's figure, which stands large over them. */
    year: wordsAroundFigure(t(RESULT.year, { figure: FIGURE_SLOT })),
    /** "32,100 kWh a year", said in one breath. */
    yearOf: (figure: string): TranslatedText => t(RESULT.year, { figure }),
    coming: t(RESULT.coming),
    unknown: t(RESULT.unknown),
    offline: t(RESULT.offline),
    yearFailed: t(RESULT.yearFailed),
    none: t(RESULT.none),
    noneWhy: t(RESULT.noneWhy),
    /** "Go to Wiring": the way back to the step a line speaks of. */
    goTo: (which: StudioStep) => t(RESULT.goTo, { step: step(which) }),
    tools: t(RESULT.tools),
    note: {
      faults: (count: number, which: CountedStep) => t(NOTE.faults, { count, step: step(which) }),
      toCheck: (count: number, which: CountedStep) => t(NOTE.toCheck, { count, step: step(which) }),
      /** `also`: the second step that is not done, named in the same line. */
      notDone: (which: CountedStep, also?: CountedStep) =>
        also === undefined
          ? t(NOTE.notDone, { step: step(which) })
          : t(NOTE.notDoneBoth, { first: step(which), second: step(also) }),
      noMeter: t(NOTE.noMeter),
      unfit: (count: number) => t(NOTE.unfit, { count }),
      hold: (count: number) => t(NOTE.hold, { count }),
      /** What the BOM does with the panels that no longer fit. */
      counted: (count: number) => t(NOTE.counted, { count }),
      missing: (which: CountedStep) => t(MISSING[which]),
      failed: (which: CountedStep) => t(FAILED[which]),
    },
    customer: {
      show: t(CUSTOMER.show),
      title: t(CUSTOMER.title),
      /** "about 32,100", over "kWh a year": a customer reads it as what comes, not as a promise. */
      about: (figure: string): TranslatedText => t(CUSTOMER.about, { figure }),
      draft: t(CUSTOMER.draft),
      signed: t(CUSTOMER.signed),
      /** Asked first, where panels no longer fit: under how many they are. */
      unfit: (count: number) => t(CUSTOMER.unfit, { count }),
      anyway: t(CUSTOMER.anyway),
    },
  };
}

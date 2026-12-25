import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { sentencesOf } from './list-of';

type T = Translator['t'];

/** The offer of the Wiring step: a whole wiring, and one yes. Nothing is the design's before it. */
const OFFER = {
  title: /*i18n*/ { id: '{count, plural, one {Wiring for # panel} other {Wiring for # panels}}' },
  best: /*i18n*/ { id: 'Best fit' },
  nearest: /*i18n*/ { id: 'Nearest' },
  half: /*i18n*/ { id: 'If one stops, half still works' },
  most: /*i18n*/ { id: 'If one stops, most still works' },
  picked: /*i18n*/ { id: 'Your pick' },
  all: /*i18n*/ { id: 'All inverters' },
  inCatalog: /*i18n*/ { id: '{count, plural, other {# in your catalog}}' },
  engineer: /*i18n*/ { id: 'Your engineer checks and signs before you build.' },
  over: /*i18n*/ { id: 'Your old wiring stays until you say yes.' },
  bare: /*i18n*/ { id: 'Your panels are new, so the strings are new too.' },
  fewer: /*i18n*/ {
    id: '{count, plural, one {# panel comes off when you say yes. Undo puts it back.} other {# panels come off when you say yes. Undo puts them back.}}',
  },
  use: /*i18n*/ { id: 'Use this wiring' },
  /** Said once a first offer takes longer than a moment. */
  slow: /*i18n*/ { id: 'We are making the strings. A big site takes some seconds.' },
  heights: /*i18n*/ {
    id: 'We are reading the heights and the sun around the house. It can take some seconds.',
  },
  /** The four numbers, from the sun to the meter: open where each comes from. */
  figures: /*i18n*/ {
    id: '{panels} of panels, {strings}, {inverter} of inverter, {phase}. See where each number is from',
  },
  figuresAsk: /*i18n*/ {
    id: '{panels} of panels, {strings}, {inverter} of inverter. We take a 3-phase meter. Tap to say which it is',
  },
  phaseMaybe: /*i18n*/ { id: '3-phase?' },
} as const;

const NONE = {
  failed: /*i18n*/ { id: 'We could not make the wiring' },
  failedWhy: /*i18n*/ { id: 'Your panels are as you left them. Nothing changed.' },
  noAir: /*i18n*/ { id: 'How cold does it get here?' },
  noAirWhy: /*i18n*/ {
    id: 'No weather station is near. Type the coldest dawn, and we make the strings.',
  },
  typeIt: /*i18n*/ { id: 'Type it' },
  tooFew: /*i18n*/ {
    id: '{count, plural, one {# panel is too few for your inverters} other {# panels are too few for your inverters}}',
  },
  tooFewWhy: /*i18n*/ {
    id: '{count, plural, one {Your smallest inverter needs # panel} other {Your smallest inverter needs # panels that face one way}}',
  },
  /** One way is the sure one: what faces another way counts only where it makes a string of its own. */
  tooFewKw: /*i18n*/ {
    id: '{count, plural, one {Your smallest inverter needs # panel} other {Your smallest inverter needs # panels, best all facing one way}}',
  },
  tooFewSides: /*i18n*/ { id: 'Too few panels face one way' },
  addPanels: /*i18n*/ { id: 'Add panels' },
  empty: /*i18n*/ { id: 'Your catalog has no inverter' },
  askOwner: /*i18n*/ { id: 'Ask your owner to add one' },
  emptyWhy: /*i18n*/ { id: 'Add one, and we make the wiring.' },
  addYours: /*i18n*/ { id: 'Add an inverter' },
  noneFits: /*i18n*/ {
    id: '{count, plural, one {No inverter here fits # panel} other {No inverter here fits # panels}}',
  },
  /** One or more of them carry all the panels, and are far too big for them. */
  noneRight: /*i18n*/ {
    id: '{count, plural, one {No inverter here has the right size for # panel} other {No inverter here has the right size for # panels}}',
  },
  addAnother: /*i18n*/ { id: 'Add another inverter' },
  takeCount: /*i18n*/ { id: 'Use {count, number}' },
  takeSize: /*i18n*/ { id: 'Use {size}' },
  takePanels: /*i18n*/ { id: '{count, plural, one {Use # panel} other {Use # panels}}' },
  onePhase: /*i18n*/ { id: 'A 1-phase meter is too small for this roof' },
  noPlace: /*i18n*/ { id: 'We found no place for the inverter' },
  toRoof: /*i18n*/ { id: 'Go to Roof' },
  noPlaceWhy: /*i18n*/ { id: 'Draw a wall or a flat roof near the panels.' },
  full: /*i18n*/ { id: 'This is more wiring than one design holds' },
  fullWhy: /*i18n*/ { id: 'Pick a bigger inverter, or split the site into two designs.' },
} as const;

/** Own strings asked for before a new share of the roof takes them (`E34`). */
const RENEW = {
  title: /*i18n*/ {
    id: '{count, plural, one {You made # string by hand} other {You made # strings by hand}}',
  },
  keep: /*i18n*/ { id: 'Keep my {count, number}' },
  keepWhy: /*i18n*/ { id: 'Only the other panels get new strings' },
  /* Strings made by hand on an inverter that goes. */
  keepGone: /*i18n*/ {
    id: '{count, plural, one {# of them goes with its inverter} other {# of them go with their inverters}}',
  },
  all: /*i18n*/ { id: 'Make all new' },
  allWhy: /*i18n*/ { id: 'Undo brings yours back' },
  newWiring: /*i18n*/ { id: 'New wiring' },
  battery: /*i18n*/ {
    id: '{count, plural, one {The battery goes too} other {# batteries go too}}',
  },
  batteryOf: /*i18n*/ { id: 'The {kwh} battery goes too' },
  goOn: /*i18n*/ { id: 'Continue' },
  back: /*i18n*/ { id: 'Undo brings it all back' },
} as const;

/** Why a tile of the offer stands there. */
const WHY = {
  best: OFFER.best,
  nearest: OFFER.nearest,
  half: OFFER.half,
  most: OFFER.most,
  picked: OFFER.picked,
} as const;

/** Batteries that go with their inverters; `kwh`: what the only one holds. */
type BatteriesSaid = { readonly count: number; readonly kwh: string | null };
const batteriesSaid = (t: T, { count, kwh }: BatteriesSaid): TranslatedText =>
  kwh === null ? t(RENEW.battery, { count }) : t(RENEW.batteryOf, { kwh });
const withBattery = (t: T, line: TranslatedText, batteries: BatteriesSaid): TranslatedText =>
  batteries.count === 0 ? line : sentencesOf(t, line, batteriesSaid(t, batteries));

export function studioWiringOfferWords(t: T) {
  return {
    title: (panels: number) => t(OFFER.title, { count: panels }),
    why: (why: keyof typeof WHY) => t(WHY[why]),
    all: t(OFFER.all),
    inCatalog: (count: number) => t(OFFER.inCatalog, { count }),
    engineer: t(OFFER.engineer),
    over: t(OFFER.over),
    bare: t(OFFER.bare),
    slow: t(OFFER.slow),
    heights: t(OFFER.heights),
    /** What an offer for fewer panels takes off, said before its yes. */
    fewer: (count: number) => t(OFFER.fewer, { count }),
    use: t(OFFER.use),
    /** `phase` `null`: nobody said which meter it is, and the press asks. */
    figures: (
      values: {
        readonly panels: string;
        readonly strings: TranslatedText;
        readonly inverter: string;
      },
      phase: TranslatedText | null,
    ) => (phase === null ? t(OFFER.figuresAsk, values) : t(OFFER.figures, { ...values, phase })),
    phaseMaybe: t(OFFER.phaseMaybe),
    failed: t(NONE.failed),
    failedWhy: t(NONE.failedWhy),
    noAir: t(NONE.noAir),
    noAirWhy: t(NONE.noAirWhy),
    typeIt: t(NONE.typeIt),
    /** Enough panels in all, but no side has so many. */
    tooFew: (count: number, least: number) =>
      count < least ? t(NONE.tooFew, { count }) : t(NONE.tooFewSides),
    tooFewWhy: (least: number, oneWay: boolean) =>
      t(oneWay ? NONE.tooFewWhy : NONE.tooFewKw, { count: least }),
    addPanels: t(NONE.addPanels),
    empty: t(NONE.empty),
    askOwner: t(NONE.askOwner),
    emptyWhy: t(NONE.emptyWhy),
    addYours: t(NONE.addYours),
    /** `takes`: one of them would carry them all, but in the wrong size. */
    noneFits: (count: number, takes: boolean) =>
      t(takes ? NONE.noneRight : NONE.noneFits, { count }),
    addAnother: t(NONE.addAnother),
    /** "Use 3": so many of it carry the roof. */
    takeCount: (count: number) => t(NONE.takeCount, { count }),
    takeSize: (size: string) => t(NONE.takeSize, { size }),
    takePanels: (count: number) => t(NONE.takePanels, { count }),
    onePhase: t(NONE.onePhase),
    noPlace: t(NONE.noPlace),
    noPlaceWhy: t(NONE.noPlaceWhy),
    toRoof: t(NONE.toRoof),
    full: t(NONE.full),
    fullWhy: t(NONE.fullWhy),
    renew: {
      title: (count: number) => t(RENEW.title, { count }),
      keep: (count: number) => t(RENEW.keep, { count }),
      /** Each says it where a battery goes with its inverter; `gone`: the strings that go with theirs. */
      keepWhy: (batteries: BatteriesSaid, gone: number) => {
        const line = t(RENEW.keepWhy);
        const said = gone === 0 ? line : sentencesOf(t, line, t(RENEW.keepGone, { count: gone }));
        return withBattery(t, said, batteries);
      },
      all: t(RENEW.all),
      allWhy: (batteries: BatteriesSaid) => withBattery(t, t(RENEW.allWhy), batteries),
      battery: (batteries: BatteriesSaid) => batteriesSaid(t, batteries),
      goOn: t(RENEW.goOn),
      back: t(RENEW.back),
      newWiring: t(RENEW.newWiring),
    },
  };
}

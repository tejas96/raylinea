import { type UiLanguage, type WholeLanguage, wholeLanguageOf } from './languages';

/** An hour and the one after the last, both on a clock of 24. */
type Hours = readonly [from: number, to: number];

/**
 * How people of a language type a day, beside what its calendar names it: short forms, forms with an
 * ending, and the language in Latin letters. Facts of the language, not words of ours, so they are here
 * and not in `packages/i18n`. Every list may be empty.
 */
export interface SpokenDays {
  /** Days from today. `null`: holds the word of a day and means none ("Guten Morgen"). */
  readonly near: Readonly<Record<string, number | null>>;
  /** 1 = Monday … 7 = Sunday. */
  readonly weekdays: Readonly<Record<string, number>>;
  readonly parts: Readonly<Record<string, Hours>>;
  /** They lead to a day or a time and go with it: "on Friday", "um 10 Uhr". */
  readonly before: readonly string[];
  /** They follow it and go with it: "10 Uhr", "कल तक". */
  readonly after: readonly string[];
  /** What stands between a time and the part of the day. */
  readonly between: readonly string[];
  /** With `*` for the day: it is the day, and the sentence needs the words: "the crew for *". */
  readonly keep: readonly string[];
  /** With `*`: a day that is only spoken of: "the invoice of *". */
  readonly about: readonly string[];
  /** With `*` for a name: who shall do it. */
  readonly who: readonly string[];
  /** The ways to write a day of a month by its number: with the month as `*`, and alone. */
  readonly ordinals: {
    readonly withMonth: (day: number) => readonly string[];
    readonly alone: (day: number) => readonly string[];
  };
}

const NO_ORDINALS = { withMonth: () => [], alone: () => [] };

const LATIN_HINDI: SpokenDays = {
  near: { aaj: 0, aj: 0, kal: 1, parso: 2, parson: 2, parsoon: 2 },
  weekdays: {
    ...{ somvar: 1, somwar: 1, somvaar: 1, mangalvar: 2, mangalwar: 2, mangalvaar: 2 },
    ...{ budhvar: 3, budhwar: 3, budhvaar: 3, guruvar: 4, guruwar: 4, guruvaar: 4, veervar: 4 },
    ...{ shukravar: 5, shukrawar: 5, shukrvar: 5, shukrwar: 5, shukravaar: 5 },
    ...{ shanivar: 6, shaniwar: 6, shanivaar: 6, ravivar: 7, raviwar: 7, ravivaar: 7, itvar: 7 },
  },
  parts: {
    ...{ subah: [4, 12], subha: [4, 12], savere: [4, 12], dopahar: [12, 16], dopeher: [12, 16] },
    ...{ shaam: [16, 20], sham: [16, 20], raat: [20, 24] },
  },
  before: ['tarikh', 'tareekh', 'agle'],
  after: ['baje', 'bje', 'ko', 'tak', 'par', 'se'],
  between: [],
  keep: ['* ke', '* ka', '* ki', 'har *'],
  about: ['pichle *', 'pichhle *', 'beete *'],
  who: ['* ke liye'],
  ordinals: {
    withMonth: () => [],
    alone: (day) => [`${day} tarikh`, `${day} tareekh`, `${day} taarikh`],
  },
};

const LATIN_MARATHI: SpokenDays = {
  near: { aaj: 0, udya: 1, udyaa: 1, parva: 2, parwa: 2 },
  weekdays: {
    ...{ somvari: 1, somwari: 1, mangalvari: 2, mangalwari: 2, budhvari: 3, budhwari: 3 },
    ...{ guruvari: 4, guruwari: 4, shukravari: 5, shukrawari: 5, shukrvari: 5 },
    ...{ shanivari: 6, shaniwari: 6, ravivari: 7, raviwari: 7 },
  },
  parts: {
    ...{ sakali: [4, 12], sakaali: [4, 12], dupari: [12, 16], sandhyakali: [16, 20] },
    ratri: [20, 24],
  },
  before: ['tarikh', 'pudhchya', 'yetya'],
  after: ['vajta', 'vajata', 'wajta', 'vaajta', 'vajeparyant', 'paryant', 'rojee', 'roji', 'pasun'],
  between: [],
  keep: ['dar *', '* sathi', '* saathi', '* chya'],
  about: ['magil *', 'gelya *'],
  who: ['* sathi', '* saathi'],
  ordinals: { withMonth: () => [], alone: (day) => [`${day} tarkhela`, `${day} tarkhe`] },
};

const all = (
  one: SpokenDays['ordinals'],
  other: SpokenDays['ordinals'],
): SpokenDays['ordinals'] => ({
  withMonth: (day) => [...one.withMonth(day), ...other.withMonth(day)],
  alone: (day) => [...one.alone(day), ...other.alone(day)],
});

const joined = (one: SpokenDays, other: SpokenDays): SpokenDays => ({
  near: { ...one.near, ...other.near },
  weekdays: { ...one.weekdays, ...other.weekdays },
  parts: { ...one.parts, ...other.parts },
  before: [...one.before, ...other.before],
  after: [...one.after, ...other.after],
  between: [...one.between, ...other.between],
  keep: [...one.keep, ...other.keep],
  about: [...one.about, ...other.about],
  who: [...one.who, ...other.who],
  ordinals: all(one.ordinals, other.ordinals),
});

const TEENS = [11, 12, 13];
const ENGLISH_ENDS: Readonly<Record<number, string>> = { 1: 'st', 2: 'nd', 3: 'rd' };
const englishDay = (day: number) =>
  `${day}${TEENS.includes(day) ? 'th' : (ENGLISH_ENDS[day % 10] ?? 'th')}`;

const SPOKEN: Readonly<Record<WholeLanguage, SpokenDays>> = {
  en: {
    near: { 'day after tomorrow': 2, 'the day after tomorrow': 2, tmrw: 1, tmr: 1, tonight: 0 },
    // "sat" and "sun" are more often a verb and the sun.
    weekdays: { mon: 1, tue: 2, tues: 2, wed: 3, thu: 4, thur: 4, thurs: 4, fri: 5 },
    parts: {
      morning: [4, 12],
      afternoon: [12, 18],
      evening: [16, 23],
      tonight: [17, 24],
      night: [18, 24],
    },
    before: ['on', 'by', 'at', 'until', 'before', 'next'],
    after: ["o'clock"],
    between: ['in', 'the'],
    keep: ['for *', 'every *', 'each *'],
    about: ['of *', 'since *', 'last *', 'dated *'],
    who: ['for *'],
    ordinals: {
      withMonth: (day) => [
        `${englishDay(day)} *`,
        `${englishDay(day)} of *`,
        `the ${englishDay(day)} of *`,
        `* ${englishDay(day)}`,
        `${day} of *`,
      ],
      alone: (day) => [englishDay(day), `the ${englishDay(day)}`],
    },
  },
  de: {
    near: { 'guten morgen': null, 'am morgen': null, 'jeden morgen': null, 'diesen morgen': 0 },
    weekdays: { sonnabend: 6 },
    parts: {
      früh: [4, 12],
      vormittag: [6, 12],
      mittag: [11, 15],
      nachmittag: [12, 18],
      abend: [17, 24],
      nacht: [20, 24],
    },
    before: ['am', 'um', 'bis', 'vor', 'ab', 'nächsten', 'kommenden', 'nächste'],
    after: ['uhr'],
    between: ['am', 'in', 'der'],
    keep: ['für *', 'jeden *', 'jede *'],
    about: ['vom *', 'seit *', 'letzten *', 'letzte *'],
    who: ['für *'],
    ordinals: NO_ORDINALS,
  },
  hi: joined(
    {
      near: {},
      weekdays: { इतवार: 7, मंगल: 2, बृहस्पतिवार: 4, वीरवार: 4 },
      parts: {},
      before: ['तारीख', 'अगले'],
      after: ['बजे', 'को', 'तक', 'पर', 'से'],
      between: [],
      keep: ['* के', '* का', '* की', 'हर *'],
      about: ['पिछले *', 'बीते *'],
      who: ['* के लिए'],
      ordinals: { withMonth: () => [], alone: (day) => [`${day} तारीख`] },
    },
    LATIN_HINDI,
  ),
  mr: joined(
    {
      near: { परवा: 2, परवाला: 2, उद्याला: 1 },
      weekdays: {
        ...{ सोमवारी: 1, मंगळवारी: 2, बुधवारी: 3, गुरुवारी: 4, शुक्रवारी: 5, शनिवारी: 6 },
        ...{ रविवारी: 7, सोमवारपर्यंत: 1, मंगळवारपर्यंत: 2, बुधवारपर्यंत: 3, गुरुवारपर्यंत: 4 },
        ...{ शुक्रवारपर्यंत: 5, शनिवारपर्यंत: 6, रविवारपर्यंत: 7 },
      },
      parts: { सकाळी: [4, 12], दुपारी: [12, 16], संध्याकाळी: [16, 20], रात्री: [20, 24] },
      before: ['तारीख', 'पुढच्या', 'येत्या'],
      after: ['वाजता', 'पर्यंत', 'रोजी', 'ला', 'पासून'],
      between: [],
      keep: ['दर *', '* साठी', '* च्या'],
      about: ['मागील *', 'गेल्या *'],
      who: ['* साठी'],
      ordinals: { withMonth: () => [], alone: (day) => [`${day} तारखेला`, `${day} तारीख`] },
    },
    LATIN_MARATHI,
  ),
};

/** The reader's own language first; the others of the market are typed into the same line. */
export function spokenDaysOf(languages: readonly UiLanguage[]): SpokenDays {
  return [...new Set(languages.map(wholeLanguageOf))]
    .map((language) => SPOKEN[language])
    .reduceRight((others, own) => joined(others, own));
}

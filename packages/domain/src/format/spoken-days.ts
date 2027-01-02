import type { UiLanguage } from './languages';

/** An hour and the one after the last, both on a clock of 24. */
type Hours = readonly [from: number, to: number];

/**
 * How people of a language type a day, beside what its calendar names it: short forms, forms with an
 * ending, and the language in Latin letters. Facts of the language, not words of ours, so they are here
 * and not in `packages/i18n`. Every list may be empty.
 */
interface SpokenDays {
  /** Days from today. `null`: holds the word of a day and means none ("Guten Morgen"). */
  readonly near: Readonly<Record<string, number | null>>;
  /** 1 = Monday … 7 = Sunday. */
  readonly weekdays: Readonly<Record<string, number>>;
  readonly parts: Readonly<Record<string, Hours>>;
  /** What stands behind the figure of a time. */
  readonly after: readonly string[];
  /** What stands between a time and the part of the day. */
  readonly between: readonly string[];
}

const LATIN_HINDI: SpokenDays = {
  near: { aaj: 0, aj: 0, kal: 1, parso: 2, parson: 2, parsoon: 2 },
  weekdays: {
    ...{ somvar: 1, somwar: 1, somvaar: 1, mangalvar: 2, mangalwar: 2, mangalvaar: 2 },
    ...{ budhvar: 3, budhwar: 3, budhvaar: 3, guruvar: 4, guruwar: 4, guruvaar: 4, veervar: 4 },
    ...{ shukravar: 5, shukrawar: 5, shukrvar: 5, shukrwar: 5, shukravaar: 5 },
    ...{ shanivar: 6, shaniwar: 6, shanivaar: 6, ravivar: 7, raviwar: 7, ravivaar: 7, itvar: 7 },
  },
  parts: { subah: [4, 12], dopahar: [12, 16], shaam: [16, 20], sham: [16, 20], raat: [20, 24] },
  after: ['baje', 'ko', 'tak'],
  between: [],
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
  after: ['vajta', 'vajata', 'wajta', 'vajeparyant', 'paryant'],
  between: [],
};

const joined = (one: SpokenDays, other: SpokenDays): SpokenDays => ({
  near: { ...one.near, ...other.near },
  weekdays: { ...one.weekdays, ...other.weekdays },
  parts: { ...one.parts, ...other.parts },
  after: [...one.after, ...other.after],
  between: [...one.between, ...other.between],
});

const SPOKEN: Readonly<Record<UiLanguage, SpokenDays>> = {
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
    after: [],
    between: ['in', 'the'],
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
    after: [],
    between: ['am', 'in', 'der'],
  },
  hi: joined(LATIN_HINDI, {
    near: {},
    weekdays: { इतवार: 7, मंगल: 2, बृहस्पतिवार: 4, वीरवार: 4 },
    parts: {},
    after: [],
    between: [],
  }),
  mr: joined(LATIN_MARATHI, {
    near: { परवा: 2, परवाला: 2, उद्याला: 1 },
    weekdays: {
      ...{ सोमवारी: 1, मंगळवारी: 2, बुधवारी: 3, गुरुवारी: 4, शुक्रवारी: 5, शनिवारी: 6 },
      ...{ रविवारी: 7, सोमवारपर्यंत: 1, मंगळवारपर्यंत: 2, बुधवारपर्यंत: 3, गुरुवारपर्यंत: 4 },
      ...{ शुक्रवारपर्यंत: 5, शनिवारपर्यंत: 6, रविवारपर्यंत: 7 },
    },
    parts: { सकाळी: [4, 12], दुपारी: [12, 16], संध्याकाळी: [16, 20], रात्री: [20, 24] },
    after: [],
    between: [],
  }),
};

/** The reader's own language first; the others of the market are typed into the same line. */
export function spokenDaysOf(languages: readonly UiLanguage[]): SpokenDays {
  return [...new Set(languages)]
    .map((language) => SPOKEN[language])
    .reduceRight((others, own) => joined(others, own));
}

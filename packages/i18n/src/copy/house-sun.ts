import type { TranslatedText } from '@raylinea/contracts';
import type { HouseSunShown, ShadeSource, SunDayEnd, SunDayMonth } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { objectKindName } from './studio-objects';

/** The page of the sun and the shade on the customer's roof, in the customer's voice. */
const SUN = {
  title: /*i18n*/ { id: 'Sun and shade on your roof' },
  percent: /*i18n*/ { id: '{percent}%' },
  reaches: /*i18n*/ { id: 'of the year’s sun reaches your panels.' },
  least: /*i18n*/ { id: '{percent}% or less' },
  full: /*i18n*/ { id: 'Full sun' },
  takes: /*i18n*/ { id: 'Shade takes' },
  takesLittle: /*i18n*/ { id: 'Less than 1%' },
  takesNothing: /*i18n*/ { id: 'Nothing' },
  leastPanel: /*i18n*/ { id: 'Panel with the least sun' },
  from: /*i18n*/ { id: 'Shade from' },
  shaded: /*i18n*/ { id: '{count, plural, one {Shade on # panel} other {Shade on # panels}}' },
  noShade: /*i18n*/ { id: 'No shade' },
  morning: /*i18n*/ { id: '{hour} am' },
  noon: /*i18n*/ { id: '12 noon' },
  afternoon: /*i18n*/ { id: '{hour} pm' },
  north: /*i18n*/ { id: 'N' },
  colours: /*i18n*/ { id: 'Yellow: in the sun. Dark: in shade.' },
  scanned: /*i18n*/ {
    id: 'Worked out on the 3D model of your house and the houses near it.',
  },
  notScanned: /*i18n*/ {
    id: 'Worked out on the 3D model of your house. The houses near it are not in this check.',
  },
  see: /*i18n*/ { id: 'See the shadows by the hour' },
  hide: /*i18n*/ { id: 'Hide the shadows by the hour' },
} as const;

const DAY: Record<SunDayEnd, Record<SunDayMonth, { id: string }>> = {
  longest: {
    6: /*i18n*/ { id: '21 June, the longest day' },
    12: /*i18n*/ { id: '21 December, the longest day' },
  },
  shortest: {
    6: /*i18n*/ { id: '21 June, the shortest day' },
    12: /*i18n*/ { id: '21 December, the shortest day' },
  },
};

/** What is no thing of the list a person draws from, and the two of it whose name says nothing to a customer. */
const SOURCE = {
  parapet: /*i18n*/ { id: 'Parapet wall' },
  roof: /*i18n*/ { id: 'A higher roof' },
  around: /*i18n*/ { id: 'Houses and trees nearby' },
  panels: /*i18n*/ { id: 'Other panel rows' },
  hills: /*i18n*/ { id: 'Hills' },
  other: /*i18n*/ { id: 'Things on the roof' },
} as const;

const NOON = 12;

/** The hour of a day as its clock says it. */
function hourText(t: Translator['t'], clock: number): TranslatedText {
  if (clock === NOON) return t(SUN.noon);
  return clock < NOON ? t(SUN.morning, { hour: clock }) : t(SUN.afternoon, { hour: clock - NOON });
}

function sourceName(t: Translator['t'], source: ShadeSource): TranslatedText {
  switch (source) {
    case 'parapet':
    case 'roof':
    case 'around':
    case 'panels':
    case 'hills':
      return t(SOURCE[source]);
    case 'other_box':
    case 'other_round':
      return t(SOURCE.other);
    default:
      return objectKindName(t, source);
  }
}

export function houseSunWords(t: Translator['t']) {
  const percent = (value: number): TranslatedText => t(SUN.percent, { percent: value });
  return {
    title: t(SUN.title),
    percent,
    /** After the figure itself, which is drawn large over it. */
    reaches: t(SUN.reaches),
    /** The two ends of the colours. */
    keyFrom: (value: number) => t(SUN.least, { percent: value }),
    keyTo: t(SUN.full),
    takes: t(SUN.takes),
    taken: (taken: HouseSunShown['taken']): TranslatedText => {
      if (taken.is === 'percent') return percent(taken.percent);
      return t(taken.is === 'little' ? SUN.takesLittle : SUN.takesNothing);
    },
    leastPanel: t(SUN.leastPanel),
    from: t(SUN.from),
    /** Each by its name, one time. */
    sources: (from: readonly ShadeSource[]): TranslatedText =>
      assembled([...new Set(from.map((source) => sourceName(t, source)))].join(' · ')),
    day: (end: SunDayEnd, month: SunDayMonth) => t(DAY[end][month]),
    hour: (clock: number) => hourText(t, clock),
    shaded: (count: number) => (count === 0 ? t(SUN.noShade) : t(SUN.shaded, { count })),
    north: t(SUN.north),
    colours: t(SUN.colours),
    how: (scanned: boolean) => t(scanned ? SUN.scanned : SUN.notScanned),
    see: t(SUN.see),
    hide: t(SUN.hide),
  };
}

export type HouseSunWords = ReturnType<typeof houseSunWords>;

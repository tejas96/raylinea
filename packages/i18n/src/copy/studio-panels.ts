import type { TranslatedText } from '@raylinea/contracts';
import { type ObjectKind, PANEL_TECHNOLOGIES, type PanelNumber } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { shownAsSent } from './assembled';
import { catalogTechnology } from './catalog-settings';
import { studioPanelsCardWords } from './studio-panels-card';
import { studioPanelsChangeWords } from './studio-panels-change';
import { studioPanelsCutWords } from './studio-panels-cut';
import { studioPanelsManyWords } from './studio-panels-many';
import { studioPanelsPlaceWords } from './studio-panels-place';
import { studioPanelsRowWords } from './studio-panels-row';
import { studioPanelsSafetyWords } from './studio-panels-safety';
import { studioPanelsSunWords } from './studio-panels-sun';

type T = Translator['t'];

/**
 * The Panels step: its picker — the shelf, the filter, one panel's numbers — and the
 * pill that says the design's panels in one line. A mark (`ALMM`, `DCR`), a brand, kWp and kWh are
 * never translated, nor are a datasheet's own names (Voc, Isc).
 */
const PICKER = {
  title: /*i18n*/ { id: 'Which panel?' },
  markFirst: /*i18n*/ { id: 'This home may get the subsidy. {mark} panels come first.' },
  markFirstShort: /*i18n*/ { id: '{mark} first, for the subsidy' },
  matching: /*i18n*/ { id: '{count} of {total} match' },
  searchFor: /*i18n*/ { id: 'Brand or watts' },
  search: /*i18n*/ { id: 'Search' },
  searchClose: /*i18n*/ { id: 'Close the search' },
  clear: /*i18n*/ { id: 'Clear' },
  filter: /*i18n*/ { id: 'Filter' },
  atLeast: /*i18n*/ { id: 'At least' },
  anyWatts: /*i18n*/ { id: 'Any' },
  markOnly: /*i18n*/ { id: '{mark} only' },
  markNone: /*i18n*/ { id: 'No panel in your catalog has the {mark} mark' },
  markOwn: /*i18n*/ { id: 'Only the panel in this design has the {mark} mark' },
  fits: /*i18n*/ { id: '{count, plural, one {# fits here} other {# fit here}}' },
  fewer: /*i18n*/ { id: 'Changes to {count, number}' },
  counting: /*i18n*/ { id: 'Counting how many fit' },
  noMark: /*i18n*/ { id: 'No {mark} mark' },
  noSubsidy: /*i18n*/ { id: 'No subsidy' },
  outOfStock: /*i18n*/ { id: 'Out of stock' },
  ended: /*i18n*/ { id: 'No longer made' },
  preferred: /*i18n*/ { id: 'Preferred' },
  addOwn: /*i18n*/ { id: 'Add your own panel' },
  addOwnShort: /*i18n*/ { id: 'Add your own' },
  numbers: /*i18n*/ { id: 'See all numbers' },
  numbersShort: /*i18n*/ { id: 'Numbers' },
  use: /*i18n*/ { id: 'Use this panel' },
  useShort: /*i18n*/ { id: 'Use it' },
  needsSize: /*i18n*/ { id: 'Check its watts, length and width first' },
  failed: /*i18n*/ { id: 'Could not load panels' },
  retry: /*i18n*/ { id: 'Try again' },
  failedWhy: /*i18n*/ { id: 'Check your connection' },
  failedOwn: /*i18n*/ { id: 'The panel in this design still works' },
  empty: /*i18n*/ { id: 'No panel in your catalog' },
  emptyWhy: /*i18n*/ { id: 'Add the panel you sell. Its datasheet has every number.' },
  noMatch: /*i18n*/ { id: 'No panel matches' },
  unmarked: /*i18n*/ {
    id: 'No {mark} mark in your catalog. Net metering needs an {mark} panel, and {mark} cells too from {date}.',
  },
  unmarkedNow: /*i18n*/ {
    id: 'No {mark} mark in your catalog. Net metering needs an {mark} panel.',
  },
  back: /*i18n*/ { id: 'Back to the panels' },
  missing: /*i18n*/ { id: 'Missing' },
  fillMissing: /*i18n*/ {
    id: '{count, plural, one {Fill in # missing number} other {Fill in # missing numbers}}',
  },
  fillShort: /*i18n*/ { id: 'Fill in' },
  filledDone: /*i18n*/ { id: 'Done' },
  price: /*i18n*/ { id: 'Price' },
  years: /*i18n*/ { id: '{count, plural, one {# year} other {# years}}' },
  more: /*i18n*/ { id: 'Show more panels' },
} as const;

/** A datasheet's numbers, as a datasheet names them. */
const NUMBER = {
  watt: /*i18n*/ { id: 'Watts' },
  lengthMm: /*i18n*/ { id: 'Length' },
  widthMm: /*i18n*/ { id: 'Width' },
  vocV: /*i18n*/ { id: 'Voc' },
  vmpV: /*i18n*/ { id: 'Vmp' },
  iscA: /*i18n*/ { id: 'Isc' },
  impA: /*i18n*/ { id: 'Imp' },
  tempCoeffVocPct: /*i18n*/ { id: 'Voc per °C' },
  tempCoeffPmaxPct: /*i18n*/ { id: 'Pmax per °C' },
  weightKg: /*i18n*/ { id: 'Weight' },
  warrantyYears: /*i18n*/ { id: 'Warranty' },
  firstYearFallPct: /*i18n*/ { id: 'First-year fall (LID)' },
  yearlyFallPct: /*i18n*/ { id: 'Fall each later year' },
} as const satisfies Record<PanelNumber, unknown>;

/** A number's unit on a datasheet; a length is drawn beside the panel, and a warranty has words. */
const UNIT: Readonly<Partial<Record<PanelNumber, string>>> = {
  watt: 'W',
  lengthMm: 'mm',
  widthMm: 'mm',
  vocV: 'V',
  vmpV: 'V',
  iscA: 'A',
  impA: 'A',
  tempCoeffVocPct: '%',
  tempCoeffPmaxPct: '%',
  weightKg: 'kg',
  firstYearFallPct: '%',
  yearlyFallPct: '%',
};

/** A panel's number by its name, and its unit. */
export const panelNumberWords = (t: Translator['t'], fact: PanelNumber) => ({
  label: t(NUMBER[fact]),
  unit: UNIT[fact] ?? null,
});

const PILL = {
  changePanel: /*i18n*/ { id: 'Change the panel: {panel}' },
  panels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  none: /*i18n*/ { id: 'No panels yet' },
} as const;

/** The Panels step's words, one group of the studio canvas's (`studioCanvasWords`). */
export function studioPanelsWords(t: T, kindName: (kind: ObjectKind) => TranslatedText) {
  /** Not one panel of the catalog has a mark net metering asks for; `date`: when its cells need it too. */
  const unmarked = (mark: string, date: string | null) =>
    date === null ? t(PICKER.unmarkedNow, { mark }) : t(PICKER.unmarked, { mark, date });
  return {
    ...studioPanelsCardWords(t, unmarked),
    ...studioPanelsCutWords(t, kindName),
    ...studioPanelsPlaceWords(t, kindName),
    ...studioPanelsRowWords(t, kindName),
    ...studioPanelsSafetyWords(t),
    ...studioPanelsManyWords(t),
    ...studioPanelsSunWords(t),
    ...studioPanelsChangeWords(t),
    title: t(PICKER.title),
    markFirst: (mark: string, short: boolean): TranslatedText =>
      t(short ? PICKER.markFirstShort : PICKER.markFirst, { mark }),
    matching: (count: string, total: string) => t(PICKER.matching, { count, total }),
    searchFor: t(PICKER.searchFor),
    search: t(PICKER.search),
    searchClose: t(PICKER.searchClose),
    clear: t(PICKER.clear),
    filter: t(PICKER.filter),
    atLeast: t(PICKER.atLeast),
    anyWatts: t(PICKER.anyWatts),
    markOnly: (mark: string) => t(PICKER.markOnly, { mark }),
    markNone: (mark: string, ownAlone: boolean) =>
      t(ownAlone ? PICKER.markOwn : PICKER.markNone, { mark }),
    /** `fewer`: more of it stand now than would once the rows are laid again. */
    fits: (count: number, fewer: boolean) => t(fewer ? PICKER.fewer : PICKER.fits, { count }),
    counting: t(PICKER.counting),
    /** A mark a panel lacks: what it costs the customer, where the mark is the incentive's own. */
    noMark: (mark: string, incentive: boolean) =>
      incentive ? t(PICKER.noSubsidy) : t(PICKER.noMark, { mark }),
    stock: (stock: 'out_of_stock' | 'discontinued') =>
      t(stock === 'out_of_stock' ? PICKER.outOfStock : PICKER.ended),
    preferred: t(PICKER.preferred),
    addOwn: (short: boolean) => t(short ? PICKER.addOwnShort : PICKER.addOwn),
    seeNumbers: (short: boolean) => t(short ? PICKER.numbersShort : PICKER.numbers),
    use: (short: boolean) => t(short ? PICKER.useShort : PICKER.use),
    needsSize: t(PICKER.needsSize),
    failed: t(PICKER.failed),
    retry: t(PICKER.retry),
    failedWhy: t(PICKER.failedWhy),
    failedOwn: t(PICKER.failedOwn),
    empty: t(PICKER.empty),
    emptyWhy: t(PICKER.emptyWhy),
    noMatch: t(PICKER.noMatch),
    unmarked,
    back: t(PICKER.back),
    missing: t(PICKER.missing),
    fillMissing: (count: number, short: boolean) =>
      short ? t(PICKER.fillShort) : t(PICKER.fillMissing, { count }),
    filledDone: t(PICKER.filledDone),
    number: (fact: PanelNumber) => t(NUMBER[fact]),
    unit: (fact: PanelNumber) => UNIT[fact],
    price: t(PICKER.price),
    years: (count: number) => t(PICKER.years, { count }),
    more: t(PICKER.more),
    /** A technology's name; one a later catalog learned shows as it was sent. */
    technology: (technology: string): TranslatedText => {
      const known = PANEL_TECHNOLOGIES.find((one) => one === technology);
      return known === undefined ? shownAsSent(technology) : catalogTechnology(t, known);
    },
    changePanel: (panel: string) => t(PILL.changePanel, { panel }),
    panels: (count: number) => t(PILL.panels, { count }),
    none: t(PILL.none),
  };
}

import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { listOf, sentencesOf } from './list-of';
import { studioWiringBatteryWords } from './studio-wiring-battery';
import { studioWiringBigWords } from './studio-wiring-big';
import { studioWiringBoxesWords } from './studio-wiring-boxes';
import { studioWiringChecksWords } from './studio-wiring-checks';
import { studioWiringFaultWords } from './studio-wiring-faults';
import type { WiringFigures } from './studio-wiring-figures';
import { studioWiringMarksWords } from './studio-wiring-marks';
import { studioWiringMeterWords } from './studio-wiring-meter';
import { studioWiringModelsWords } from './studio-wiring-models';
import { studioWiringOfferWords } from './studio-wiring-offer';
import { studioWiringPlaceWords } from './studio-wiring-place';
import { studioWiringShadeWords } from './studio-wiring-shade';
import { studioWiringPartWords, studioWiringSmallWords } from './studio-wiring-small';
import { studioWiringStringsWords } from './studio-wiring-strings';

type T = Translator['t'];

/**
 * The Wiring step (`T-M05-006`): its bar at rest, and what it says while there is no wiring. Never strong,
 * safe or enough: an engineer checks the numbers and signs.
 *
 * One word per thing, in every wiring line (`studio-wiring-*.ts`) and its Hindi and Marathi in the
 * catalogs. A percent above 100 is never shown: kW of panels on kW of inverter says it.
 *
 * | English        | Hindi                                | Marathi                               |
 * | -------------- | ------------------------------------ | ------------------------------------- |
 * | string         | स्ट्रिंग; never लड़ी, पंक्ति              | स्ट्रिंग; never रांग, माळ                 |
 * | input          | इनपुट; never MPPT                     | इनपुट; never MPPT                      |
 * | inverter       | इन्वर्टर                               | इन्व्हर्टर                                |
 * | cable          | केबल; never तार                        | केबल; never वायर                       |
 * | meter          | मीटर                                 | मीटर                                  |
 * | power company  | बिजली कंपनी                            | वीज कंपनी                              |
 * | coldest dawn   | सबसे ठंडी सुबह                          | सर्वात थंड पहाट                         |
 * | earth pit      | अर्थ पिट                               | अर्थ पिट                                |
 */
const BAR = {
  strings: /*i18n*/ { id: '{count, plural, one {# string} other {# strings}}' },
  cable: /*i18n*/ { id: '{length} of cable' },
  free: /*i18n*/ {
    id: '{count, plural, one {# panel is on no string} other {# panels are on no string}}',
  },
  mixed: /*i18n*/ { id: '{count, plural, one {# inverter, {kw}} other {# inverters, {kw}}}' },
  open: /*i18n*/ { id: 'Open {inverter}' },
  strings_: /*i18n*/ { id: 'Strings' },
  cable_: /*i18n*/ { id: 'Cable' },
  checks: /*i18n*/ { id: 'Checks' },
  toLook: /*i18n*/ { id: '{count, plural, one {# thing to look at} other {# things to look at}}' },
  next: /*i18n*/ { id: 'Next: {step}' },
  fix: /*i18n*/ { id: 'Fix it' },
  tools: /*i18n*/ { id: 'Wiring tools' },
  cablesFailed: /*i18n*/ { id: 'We could not work out the cables' },
  lookOnly: /*i18n*/ { id: 'You can look, not change' },
} as const;

const SAID = {
  none: /*i18n*/ { id: 'No wiring yet' },
  waits: /*i18n*/ { id: '{count, plural, one {# panel waits} other {# panels wait}}' },
  choose: /*i18n*/ { id: 'Choose wiring' },
  noPanels: /*i18n*/ { id: 'Place panels first' },
  noPanelsWhy: /*i18n*/ { id: 'Wiring joins them to the inverter' },
  toPanels: /*i18n*/ { id: 'Go to Panels' },
} as const;

/** The strings, or the lines of small inverters, followed the panels while another step was in hand. */
const CHANGED = {
  strings: {
    one: /*i18n*/ {
      id: '{panels, plural, one {String {nth} has # panel now} other {String {nth} has # panels now}}',
    },
    same: /*i18n*/ {
      id: '{panels, plural, one {Strings {names} have # panel now} other {Strings {names} have # panels now}}',
    },
    many: /*i18n*/ { id: '{count, plural, one {# string changed} other {# strings changed}}' },
    gone: /*i18n*/ { id: '{gone, plural, one {# string is gone} other {# strings are gone}}' },
    both: /*i18n*/ {
      id: '{count, plural, one {# string changed} other {# strings changed}}, {gone} gone',
    },
  },
  lines: {
    one: /*i18n*/ {
      id: '{panels, plural, one {Line {nth} has # panel now} other {Line {nth} has # panels now}}',
    },
    same: /*i18n*/ {
      id: '{panels, plural, one {Lines {names} have # panel now} other {Lines {names} have # panels now}}',
    },
    many: /*i18n*/ { id: '{count, plural, one {# line changed} other {# lines changed}}' },
    gone: /*i18n*/ { id: '{gone, plural, one {# line is gone} other {# lines are gone}}' },
    both: /*i18n*/ {
      id: '{count, plural, one {# line changed} other {# lines changed}}, {gone} gone',
    },
  },
  why: /*i18n*/ { id: 'They follow your panels. Undo puts them back' },
  ok: /*i18n*/ { id: 'OK' },
} as const;

/** A temperature as the station has it now, and the one the strings are cut for. */
type NewAir = { readonly now: string; readonly was: string };

/** The weather station or the catalog has other numbers now than the wiring was made with. */
const NEWS = {
  cold: /*i18n*/ { id: 'The coldest dawn here is {now} now, not {was}' },
  hot: /*i18n*/ { id: 'The hottest day here is {now} now, not {was}' },
  coldWhy: /*i18n*/ { id: 'New numbers of the weather station. Strings may get another length' },
  sheets: /*i18n*/ {
    id: '{count, plural, one {The datasheet of your inverter changed} other {The datasheets of # inverters changed}}',
  },
  hotToo: /*i18n*/ { id: 'The hottest day is {now} now' },
  sheetsToo: /*i18n*/ {
    id: '{count, plural, one {The datasheet of your inverter changed too} other {The datasheets of # inverters changed too}}',
  },
  sheetsWhy: /*i18n*/ { id: 'The new numbers are in your catalog. Strings may get another length' },
  use: /*i18n*/ { id: 'Use the new numbers' },
  keep: /*i18n*/ { id: 'Keep mine' },
} as const;

/** What a person made themself, that a change of the panels would break. */
const LOST = {
  title: /*i18n*/ { id: 'This change breaks your own work' },
  rows: /*i18n*/ {
    id: '{count, plural, one {This row has your own work on it} other {These rows have your own work on them}}',
  },
  byHand: /*i18n*/ { id: 'String {nth}, made by hand' },
  loses: /*i18n*/ { id: '{count, plural, one {It loses # panel} other {It loses # panels}}' },
  goes: /*i18n*/ { id: 'It goes with its panels' },
  stands: /*i18n*/ { id: 'It does not work any more as it is' },
  undo: /*i18n*/ { id: 'Undo brings all of it back.' },
  legs: /*i18n*/ {
    id: '{count, plural, one {# pair of legs, set by hand} other {# pairs of legs, set by hand}}',
  },
  steel: /*i18n*/ { id: 'Steel, changed by hand' },
  legsGo: /*i18n*/ { id: 'It goes with the panels over it' },
  keep: /*i18n*/ { id: 'Keep it as it was' },
  keepRows: /*i18n*/ { id: '{count, plural, one {Keep the row} other {Keep the rows}}' },
  goOn: /*i18n*/ { id: 'Change it anyway' },
  take: /*i18n*/ { id: '{count, plural, one {Take it away} other {Take them away}}' },
} as const;

/** By their place in the list, from 1; the panels on each now, where they are the same; and how many went. */
export interface StringsChanged {
  readonly strings: readonly number[];
  readonly panels: number | null;
  readonly gone: number;
}

/** The Wiring step's words, one group of the studio canvas's (`studioCanvasWords`). */
export function studioWiringWords(t: T) {
  const strings = (count: number) => t(BAR.strings, { count });
  const free = (count: number) => t(BAR.free, { count });
  return {
    bar: {
      /** "3 strings · 158 m of cable"; `length` `null` while the cables are worked out. */
      line: (count: number, length: string | null): TranslatedText =>
        length === null
          ? strings(count)
          : assembled(`${strings(count)} · ${t(BAR.cable, { length })}`),
      free,
      /** "3 strings · You can look, not change": for a person who may only look, or while another edits. */
      looks: (held: TranslatedText): TranslatedText => assembled(`${held} · ${t(BAR.lookOnly)}`),
      /** "2 inverters, 25 kW": inverters of different size have no one name. */
      mixed: (count: number, kw: string) => t(BAR.mixed, { count, kw }),
      /** "2 × Sungrow 10 kW": figures and a name, the same in every language. */
      many: (count: number, name: string, say: WiringFigures): TranslatedText =>
        assembled(count > 1 ? `${say.number(count)} × ${name}` : name),
      open: (inverter: string) => t(BAR.open, { inverter }),
      strings: t(BAR.strings_),
      cable: t(BAR.cable_),
      checks: t(BAR.checks),
      toLook: (count: number) => t(BAR.toLook, { count }),
      fix: t(BAR.fix),
      tools: t(BAR.tools),
      cablesFailed: t(BAR.cablesFailed),
    },
    /** "Next: Wiring": the blue button of a step that another follows. */
    next: (step: TranslatedText) => t(BAR.next, { step }),
    said: {
      none: t(SAID.none),
      waits: (count: number) => t(SAID.waits, { count }),
      choose: t(SAID.choose),
      noPanels: t(SAID.noPanels),
      noPanelsWhy: t(SAID.noPanelsWhy),
      toPanels: t(SAID.toPanels),
    },
    changed: {
      /** "Strings 1 and 2 have 14 panels now"; how many changed, and how many went, where that is not all. */
      line: (
        { strings, panels, gone }: StringsChanged,
        as: 'strings' | 'lines',
      ): TranslatedText => {
        const [nth] = strings;
        const count = strings.length;
        const said = CHANGED[as];
        if (nth === undefined) return t(said.gone, { gone });
        if (gone > 0) return t(said.both, { count, gone });
        if (panels === null) return t(said.many, { count });
        if (strings.length === 1) return t(said.one, { nth, panels });
        return t(said.same, {
          names: listOf(
            t,
            strings.map((each) => assembled(String(each))),
          ),
          panels,
        });
      },
      why: t(CHANGED.why),
      ok: t(CHANGED.ok),
    },
    news: {
      /** The weather first: it decides the length of every string. */
      line: (
        { cold, hot }: { readonly cold: NewAir | null; readonly hot: NewAir | null },
        sheets: number,
      ) => {
        if (cold !== null) return t(NEWS.cold, cold);
        return hot === null ? t(NEWS.sheets, { count: sheets }) : t(NEWS.hot, hot);
      },
      /** What else a yes changes, else what it may do. */
      why: (
        { cold, hot }: { readonly cold: NewAir | null; readonly hot: NewAir | null },
        sheets: number,
      ): TranslatedText => {
        if (cold === null && hot === null) return t(NEWS.sheetsWhy);
        const day = cold === null || hot === null ? null : t(NEWS.hotToo, { now: hot.now });
        const paper = sheets === 0 ? null : t(NEWS.sheetsToo, { count: sheets });
        if (day !== null && paper !== null) return sentencesOf(t, day, paper);
        return day ?? paper ?? t(NEWS.coldWhy);
      },
      use: t(NEWS.use),
      keep: t(NEWS.keep),
    },
    lost: {
      /** `rows`: how many rows the change takes away; 0 where it does more than that. */
      title: (rows: number) => (rows === 0 ? t(LOST.title) : t(LOST.rows, { count: rows })),
      byHand: (nth: number) => t(LOST.byHand, { nth }),
      /** What the change does to one string: `now` panels stay on it of `panels`. */
      line: (panels: number, now: number): TranslatedText => {
        if (now === 0) return t(LOST.goes);
        return now < panels ? t(LOST.loses, { count: panels - now }) : t(LOST.stands);
      },
      /** The legs a hand set there, in pairs; other steel changed by hand where it set none. */
      legs: (pairs: number) => (pairs === 0 ? t(LOST.steel) : t(LOST.legs, { count: pairs })),
      legsGo: t(LOST.legsGo),
      undo: t(LOST.undo),
      keep: (rows: number) => (rows === 0 ? t(LOST.keep) : t(LOST.keepRows, { count: rows })),
      goOn: (rows: number) => (rows === 0 ? t(LOST.goOn) : t(LOST.take, { count: rows })),
    },
    offer: studioWiringOfferWords(t),
    meter: studioWiringMeterWords(t),
    models: studioWiringModelsWords(t),
    string: studioWiringStringsWords(t),
    box: studioWiringBoxesWords(t),
    place: studioWiringPlaceWords(t),
    fault: studioWiringFaultWords(t),
    checks: studioWiringChecksWords(t),
    shade: studioWiringShadeWords(t),
    marks: studioWiringMarksWords(t),
    battery: studioWiringBatteryWords(t),
    small: studioWiringSmallWords(t),
    part: studioWiringPartWords(t),
    big: studioWiringBigWords(t),
  };
}

export type StudioWiringWords = ReturnType<typeof studioWiringWords>;

import type { TranslatedText } from '@raylinea/contracts';
import { bomReaderFor, type ConnectionNumbers, type DrawingReader } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { basisPaperWords } from './basis-paper';
import { bomPaperWords } from './bom-paper';
import { handoverPaperWords } from './handover-paper';
import { paperSetWords } from './paper-set';
import { siteConnectionWords } from './site-details';
import { studioBomPapersWords } from './studio-bom-papers';

type T = Translator['t'];

/** The page that prints the papers of a design for one reader: which papers go, and what the power company asks for. */
const SET = {
  count: /*i18n*/ { id: '{count, plural, one {# paper} other {# papers}}' },
  more: /*i18n*/ { id: '{count, plural, one {# more paper} other {# more papers}}' },
  none: /*i18n*/ { id: 'Tick a paper first' },
  consumer: /*i18n*/ { id: 'Consumer number' },
  application: /*i18n*/ { id: 'Application number' },
  onlyHere: /*i18n*/ {
    id: 'These two numbers go on the cover of this paper only. Type them again for the next one.',
  },
  signed: /*i18n*/ { id: 'The wiring is signed. A new DISCOM or a new load needs a new sign.' },
  noState: /*i18n*/ { id: 'Set the state in the site details first' },
  noneListed: /*i18n*/ { id: 'No DISCOM is listed for this state' },
  over: /*i18n*/ {
    id: 'The solar is {kw} and the sanctioned load is {load}. The sanctioned load must go up first.',
  },
  asked: /*i18n*/ {
    id: 'These are the papers that {operator} asks for, with a cover. We read it in: {source}, {year}.',
  },
  usual: /*i18n*/ { id: 'This is the usual set. Your DISCOM may ask for more.' },
  /** What is not in the list, and why. */
  noWiring: /*i18n*/ { id: 'Not here until the panels are wired: {papers}' },
  noSteel: /*i18n*/ {
    id: 'Not here until the app makes the steel of a table: {papers}',
  },
  noBars: /*i18n*/ { id: 'Not here: {papers}. The steel of this design has no bar to cut.' },
  /** What has no hole here, and who drills it, stands on S-04. */
  noHoles: /*i18n*/ { id: 'Not here: {papers}. S-04 says why.' },
  noInverter: /*i18n*/ { id: 'Not here until an inverter stands: {papers}' },
  wiringFailed: /*i18n*/ { id: 'Not here: {papers}. The wiring could not be worked out.' },
  yearUnread: /*i18n*/ {
    id: 'Not here: the energy report. The energy of a year could not be read.',
  },
  noEnergy: /*i18n*/ { id: 'Not here: the energy report. The energy of a year is not known.' },
  stageUnread: /*i18n*/ {
    id: 'We could not read what the drawings are for. For a plant that is built, tick its papers yourself.',
  },
  noBom: /*i18n*/ { id: 'Not here: the BOM. It has nothing for this paper.' },
  notMade: /*i18n*/ { id: 'Not made yet' },
  unreadable: /*i18n*/ {
    id: '{paper}: the signed file cannot be read. Add it again, or leave it out.',
  },
} as const;

/** Why drawings of the electric or of the structure are not in the list. */
const NO_SHEET = {
  ...{ wiring: SET.noWiring, wiring_failed: SET.wiringFailed, inverter: SET.noInverter },
  ...{ steel: SET.noSteel, bars: SET.noBars, holes: SET.noHoles },
} as const;

export function studioPaperSetWords(t: T) {
  return {
    titleFor: (reader: DrawingReader) => paperSetWords(t).titleFor(reader),
    /** The BOM by the name that stands on this reader's paper. */
    bomFor: (reader: DrawingReader) =>
      bomPaperWords(t).title({ reader: bomReaderFor(reader), money: null }),
    /** What that BOM says more, or less, than the list on the screen; `null`: it says the same as the paper's name. */
    bomShows: (reader: DrawingReader) =>
      bomReaderFor(reader) === 'crew' ? studioBomPapersWords(t).shows('crew') : null,
    basis: basisPaperWords(t).title,
    handover: handoverPaperWords(t).titleOf,
    count: (count: number) => t(SET.count, { count }),
    more: (count: number) => t(SET.more, { count }),
    none: t(SET.none),
    company: {
      ...siteConnectionWords(t),
      number: {
        consumer: t(SET.consumer),
        application: t(SET.application),
      } satisfies Readonly<Record<keyof ConnectionNumbers, TranslatedText>>,
      onlyHere: t(SET.onlyHere),
      signed: t(SET.signed),
      noState: t(SET.noState),
      noneListed: t(SET.noneListed),
      over: (kw: string, load: string) => t(SET.over, { kw, load }),
      /** Whose own paper names these, and which one. */
      asked: (operator: string, source: { readonly name: string; readonly year: number }) =>
        t(SET.asked, { operator, source: source.name, year: String(source.year) }),
      usual: t(SET.usual),
    },
    lacks: {
      drawings: (why: keyof typeof NO_SHEET, codes: readonly string[]) =>
        t(NO_SHEET[why], { papers: codes.join(', ') }),
      energy: (lost: boolean) => t(lost ? SET.yearUnread : SET.noEnergy),
      bom: t(SET.noBom),
      stage: t(SET.stageUnread),
      roof: t(SET.notMade),
    },
    /** Whose signed certificate stopped the PDF, by the name of that paper. */
    unreadable: (paper: string) => t(SET.unreadable, { paper }),
    /** What the papers that were made have not, each part said by its own words. */
    leftOut: (parts: readonly TranslatedText[]): TranslatedText | null =>
      parts.length === 0 ? null : assembled(parts.join(' ')),
  };
}

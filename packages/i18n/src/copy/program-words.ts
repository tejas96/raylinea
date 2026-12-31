import type { TranslatedText } from '@raylinea/contracts';
import type { ProgramFile, ProgramWords, StdWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';
import { drawingWords } from './drawing-words';
import { eachWord, type Words } from './each-word';

type T = Translator['t'];

/** What a design says in a file for another program: the names of its parts, and the first lines of its steel. */

const PART = {
  house: /*i18n*/ { id: 'House' },
  things: /*i18n*/ { id: 'Things' },
  panels: /*i18n*/ { id: 'Panels' },
  steel: /*i18n*/ { id: 'Steel' },
  walkways: /*i18n*/ { id: 'Walkways' },
  walkway: /*i18n*/ { id: 'Walkway' },
  panel: /*i18n*/ { id: 'Panel' },
} as const;
const TABLE = /*i18n*/ { id: 'Table {number}' };

/** What each file is called once it is saved. */
const TITLE: Words<ProgramFile> = {
  sketchup: /*i18n*/ { id: '3D model' },
  viewer: /*i18n*/ { id: '3D model with colours' },
  staad: /*i18n*/ { id: 'Steel for STAAD.Pro' },
  pvsyst: /*i18n*/ { id: 'Files for PVsyst' },
  all: /*i18n*/ { id: 'CAD and 3D files' },
};
const OF = /*i18n*/ { id: 'Design {number}, version {version}' };

const STEEL = {
  made: /*i18n*/ {
    id: 'Made with Raylinea from the 3D design. Lengths are in metres, and Y is up.',
  },
  loads: /*i18n*/ {
    id: 'This file has no support, no load and no result. The engineer adds them.',
  },
  feet: /*i18n*/ { id: 'The group _FEET has the joints where the steel is held.' },
  offsets: /*i18n*/ {
    id: 'Bars that touch have one joint. A member offset says how far each bar lies from it.',
  },
  noSection: /*i18n*/ {
    id: '{count, plural, one {# bar has} other {# bars have}} no section yet. The group _NOSECTION has them.',
  },
} as const;

export function programWords(t: T, figures: DrawingFigures): ProgramWords {
  const { roof, thing, battery, inverter, steel } = drawingWords(t, figures);
  return {
    ...{ roof, thing, battery, inverter, part: steel.ga.members.name },
    ...eachWord(t, PART),
    table: (number) => t(TABLE, { number }),
  };
}

/** Which design a file is of: the drawings' version. */
export const programOf = (
  t: T,
  of: { readonly number: number; readonly version: number },
): TranslatedText => t(OF, of);

export const programTitle = (t: T, file: ProgramFile): TranslatedText => t(TITLE[file]);

export const stdWords = (t: T, title: TranslatedText): StdWords => ({
  title,
  notes: [t(STEEL.made), t(STEEL.loads), t(STEEL.feet), t(STEEL.offsets)],
  noSection: (count) => t(STEEL.noSection, { count }),
});

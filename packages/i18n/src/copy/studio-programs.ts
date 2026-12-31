import type { TranslatedText } from '@raylinea/contracts';
import type { ProgramFile, ProgramNumber } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { type AddItemFieldWords, addItemFieldWords } from './catalog-spec-words';
import { eachWord } from './each-word';
import { programTitle } from './program-words';
import { panelNumberWords } from './studio-panels';

/** The page of a design's files for other programs. A program goes by its own name. */
const PAGE = {
  open: /*i18n*/ { id: 'CAD and 3D' },
  model: /*i18n*/ { id: 'The 3D design' },
  steel: /*i18n*/ { id: 'The steel' },
  noModel: /*i18n*/ { id: 'It comes once a roof, an object or a panel is drawn.' },
  noSteel: /*i18n*/ { id: 'It comes once the app makes the steel of a table.' },
  noPanel: /*i18n*/ { id: 'It comes once a panel is placed.' },
  units: /*i18n*/ {
    id: 'All files are in metres. A change in another program does not come back here.',
  },
  save: /*i18n*/ { id: 'Save' },
  saveAll: /*i18n*/ { id: 'Save all' },
  notSigned: /*i18n*/ { id: 'Not signed' },
  signed: /*i18n*/ { id: 'Signed' },
  someSigned: /*i18n*/ { id: 'Not all signed' },
  unread: /*i18n*/ { id: 'The signs could not be read.' },
} as const;
const DRAWINGS = /*i18n*/ {
  id: '{count, plural, one {# drawing, in true size} other {All # drawings, in true size}}',
};

const ROW = {
  dxf: { program: /*i18n*/ { id: 'AutoCAD' }, type: /*i18n*/ { id: 'DXF' } },
  pvsyst: {
    program: /*i18n*/ { id: 'PVsyst' },
    under: /*i18n*/ { id: 'House, trees and panels, for the shade' },
    type: /*i18n*/ { id: 'ZIP' },
  },
  sketchup: {
    program: /*i18n*/ { id: 'SketchUp' },
    under: /*i18n*/ { id: 'House, trees, panels and steel' },
    type: /*i18n*/ { id: 'DAE' },
  },
  viewer: {
    program: /*i18n*/ { id: 'Any 3D viewer' },
    under: /*i18n*/ { id: 'With colours, to look at' },
    type: /*i18n*/ { id: 'GLB' },
  },
  staad: {
    program: /*i18n*/ { id: 'STAAD.Pro' },
    under: /*i18n*/ { id: 'Points, bars and sections. The engineer adds the loads' },
    type: /*i18n*/ { id: 'STD' },
  },
} as const;

/** What PVsyst wants to know, and no datasheet of the design has. */
const NUMBERS = {
  title: /*i18n*/ { id: 'Numbers for PVsyst' },
  back: /*i18n*/ { id: 'Back to the files' },
  said: /*i18n*/ {
    id: 'PVsyst needs these numbers. The datasheets in this design do not have them. Take them from the paper of the maker.',
  },
  read: /*i18n*/ { id: 'PVsyst needs these numbers. Who edits the design can type them.' },
  notTyped: /*i18n*/ { id: 'Not typed yet' },
  change: /*i18n*/ { id: 'Change the numbers' },
  done: /*i18n*/ { id: 'Done' },
  halfCells: /*i18n*/ { id: 'A panel with half cells has half of them in series.' },
} as const;
const MISSING = /*i18n*/ {
  id: '{count, plural, one {Type # number first.} other {Type # numbers first.}} Until then, “Save all” leaves this out.',
};
const MISSING_READ = /*i18n*/ {
  id: '{count, plural, one {# number is not typed yet.} other {# numbers are not typed yet.}} Until then, “Save all” leaves this out.',
};
/** Those that no other step knows. */
const OWN_NUMBER = {
  cells: /*i18n*/ { id: 'Cells in series' },
  tempCoeffIscPct: /*i18n*/ { id: 'Isc per °C' },
  europeanPct: /*i18n*/ { id: 'European efficiency' },
} as const;

/** A number by its name, as the steps before have it, and its unit. */
function numberWords(t: Translator['t'], fact: ProgramNumber): AddItemFieldWords {
  switch (fact) {
    case 'cells':
      return { label: t(OWN_NUMBER.cells), unit: null };
    case 'tempCoeffIscPct':
    case 'europeanPct':
      return { label: t(OWN_NUMBER[fact]), unit: '%' };
    case 'mpptMinV':
      return addItemFieldWords(t, 'mppt.minV');
    case 'mpptMaxV':
      return addItemFieldWords(t, 'mppt.maxV');
    case 'acKw':
    case 'maxDcV':
    case 'efficiencyPct':
      return addItemFieldWords(t, fact);
    default:
      return panelNumberWords(t, fact);
  }
}

/** The version that the last file is of, and its signs; `unread`: nobody knows how they stand. */
const FROM = {
  none: /*i18n*/ { id: 'From version {version}, not signed' },
  some: /*i18n*/ { id: 'From version {version}, not all signed' },
  all: /*i18n*/ { id: 'From version {version}, signed' },
  unread: /*i18n*/ { id: 'From version {version}. The signs could not be read.' },
} as const;

/** What one row says: the program, what the file has for it, and the kind of file. */
export interface ProgramRowWords {
  readonly program: TranslatedText;
  readonly under: TranslatedText | null;
  readonly type: TranslatedText;
}

export function studioProgramsWords(t: Translator['t']) {
  const { notSigned, signed, someSigned, unread, ...page } = PAGE;
  const signs = { none: notSigned, some: someSigned, all: signed, unread };
  return {
    ...eachWord(t, page),
    title: programTitle(t, 'all'),
    numbers: {
      ...eachWord(t, NUMBERS),
      of: (fact: ProgramNumber) => numberWords(t, fact),
      /** Under the name of PVsyst: how many are still to type. */
      missing: (count: number, canType: boolean) => t(canType ? MISSING : MISSING_READ, { count }),
    },
    /** `drawings`: how many there are; `null`: they are still drawn. */
    row: (file: Exclude<ProgramFile, 'all'> | 'dxf', drawings: number | null): ProgramRowWords => {
      const { program, type } = ROW[file];
      const said = { program: t(program), type: t(type) };
      if (file !== 'dxf') return { ...said, under: t(ROW[file].under) };
      return { ...said, under: drawings === null ? null : t(DRAWINGS, { count: drawings }) };
    },
    /** `version`: `null` before a file came. */
    from: (version: number | null, stands: keyof typeof FROM): TranslatedText =>
      version === null ? t(signs[stands]) : t(FROM[stands], { version }),
  };
}

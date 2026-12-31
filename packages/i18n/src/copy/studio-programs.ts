import type { TranslatedText } from '@raylinea/contracts';
import type { ProgramFile } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { eachWord } from './each-word';
import { programTitle } from './program-words';

/** The page of a design's files for other programs. A program goes by its own name. */
const PAGE = {
  open: /*i18n*/ { id: 'CAD and 3D' },
  model: /*i18n*/ { id: 'The 3D design' },
  steel: /*i18n*/ { id: 'The steel' },
  noModel: /*i18n*/ { id: 'It comes once a roof, an object or a panel is drawn.' },
  noSteel: /*i18n*/ { id: 'It comes once the app makes the steel of a table.' },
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

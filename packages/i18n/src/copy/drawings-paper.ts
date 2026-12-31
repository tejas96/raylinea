import type { TranslatedText } from '@raylinea/contracts';
import type { DrawingReader, DrawnSheet } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import { readerNamed } from './paper-set';

/** A design's drawings as a paper, and as a CAD file: the words that are not on a sheet. */
const CAD = {
  note: /*i18n*/ { id: 'One unit is one metre. North is up.' },
  notePictured: /*i18n*/ {
    id: 'One unit is one metre. North is up. The pictures of the 3D design are not in this file.',
  },
} as const;

/** A set for one reader says so in its name, so it is not sent to another by mistake. */
const TITLE: Readonly<Record<DrawingReader, MessageRef>> = {
  customer: /*i18n*/ { id: 'Drawings for the customer' },
  discom: /*i18n*/ { id: 'Drawings for the DISCOM' },
  crew: /*i18n*/ { id: 'Drawings for the crew' },
  workshop: /*i18n*/ { id: 'Drawings for the workshop' },
  engineer: /*i18n*/ { id: 'Drawings for the engineer' },
  all: /*i18n*/ { id: 'Drawings' },
};

/** "G-02 Site plan, 1 of 3": a sheet by what stands in its own corner. */
export const drawingSheetName = ({ code, title, part }: DrawnSheet): TranslatedText =>
  assembled(`${code} ${title}${part === null ? '' : `, ${part}`}`);

export function drawingsPaperWords(t: Translator['t']) {
  return {
    /** Absent: a paper of before its reader was said. */
    titleFor: (reader: string | undefined) => t(TITLE[readerNamed(reader)]),
    cadNote: (pictured: boolean) => t(pictured ? CAD.notePictured : CAD.note),
  };
}

import type { TranslatedText } from '@raylinea/contracts';
import type { DrawnSheet } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { studioDrawingsWords } from './studio-drawings';

/** A design's drawings as a paper, and as a CAD file: the words that are not on a sheet. */
const CAD = {
  note: /*i18n*/ { id: 'One unit is one metre. North is up.' },
  notePictured: /*i18n*/ {
    id: 'One unit is one metre. North is up. The pictures of the 3D design are not in this file.',
  },
} as const;

/** "G-02 Site plan, 1 of 3": a sheet by what stands in its own corner. */
export const drawingSheetName = ({ code, title, part }: DrawnSheet): TranslatedText =>
  assembled(`${code} ${title}${part === null ? '' : `, ${part}`}`);

export function drawingsPaperWords(t: Translator['t']) {
  return {
    title: studioDrawingsWords(t).tab,
    cadNote: (pictured: boolean) => t(pictured ? CAD.notePictured : CAD.note),
  };
}

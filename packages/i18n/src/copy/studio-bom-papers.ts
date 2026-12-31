import type { TranslatedText } from '@raylinea/contracts';
import type { BomReader, PaperSize } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';

type T = Translator['t'];

/**
 * The BOM leaves its window: as an Excel, or as a paper to print or send. The drawings leave theirs with the same words:
 * as a paper, a DXF, a PNG or a file for another program. The papers' own words are `bom-paper.ts` and `drawings-paper.ts`.
 */

const PLAIN = {
  excel: /*i18n*/ { id: 'Excel' },
  title: /*i18n*/ { id: 'Print or send' },
  whoFor: /*i18n*/ { id: 'Who it is for' },
  size: /*i18n*/ { id: 'Paper size' },
  counts: /*i18n*/ { id: 'Counts only' },
  rates: /*i18n*/ { id: 'With rates' },
  look: /*i18n*/ { id: 'See the paper' },
  notSigned: /*i18n*/ { id: 'Each paper says “Not signed”' },
  signed: /*i18n*/ { id: 'Each paper says who signed, and for which version' },
  save: /*i18n*/ { id: 'Save PDF' },
  send: /*i18n*/ { id: 'Send' },
  ready: /*i18n*/ { id: 'The PDF is ready. Press Send.' },
  onComputer: /*i18n*/ { id: 'Open on a computer to save it' },
  empty: /*i18n*/ { id: 'The list has nothing for this paper' },
} as const;

const READER: Readonly<Record<BomReader, { name: MessageRef; shows: MessageRef }>> = {
  office: {
    name: /*i18n*/ { id: 'Office' },
    shows: /*i18n*/ { id: 'It shows all that the list has' },
  },
  supplier: {
    name: /*i18n*/ { id: 'Supplier' },
    shows: /*i18n*/ { id: 'It shows what to order, without your notes' },
  },
  crew: {
    name: /*i18n*/ { id: 'Crew' },
    shows: /*i18n*/ { id: 'It shows “87 + 30 extra”, and what is not on the drawings' },
  },
};

/** What a press asks for: the paper on the screen, its PDF, the BOM's Excel, the drawings' DXF and PNG, or a file for another program. */
const DOING = {
  look: {
    making: /*i18n*/ { id: 'Making the paper' },
    failed: /*i18n*/ { id: 'We could not make the paper' },
  },
  save: {
    making: /*i18n*/ { id: 'Making the PDF' },
    failed: /*i18n*/ { id: 'We could not save the PDF' },
  },
  send: {
    making: /*i18n*/ { id: 'Making the PDF' },
    failed: /*i18n*/ { id: 'We could not send the PDF' },
  },
  excel: {
    making: /*i18n*/ { id: 'Making the Excel' },
    failed: /*i18n*/ { id: 'We could not save the Excel' },
  },
  dxf: {
    making: /*i18n*/ { id: 'Making the DXF' },
    failed: /*i18n*/ { id: 'We could not save the DXF' },
  },
  png: {
    making: /*i18n*/ { id: 'Making the PNG' },
    failed: /*i18n*/ { id: 'We could not save the PNG' },
  },
  sketchup: {
    making: /*i18n*/ { id: 'Making the DAE' },
    failed: /*i18n*/ { id: 'We could not save the DAE' },
  },
  viewer: {
    making: /*i18n*/ { id: 'Making the GLB' },
    failed: /*i18n*/ { id: 'We could not save the GLB' },
  },
  staad: {
    making: /*i18n*/ { id: 'Making the STD' },
    failed: /*i18n*/ { id: 'We could not save the STD' },
  },
  pvsyst: {
    making: /*i18n*/ { id: 'Making the ZIP' },
    failed: /*i18n*/ { id: 'We could not save the ZIP' },
  },
  all: {
    making: /*i18n*/ { id: 'Making the ZIP' },
    failed: /*i18n*/ { id: 'We could not save the ZIP' },
  },
} as const;

const TROUBLE = {
  moved_on: /*i18n*/ { id: 'The design has just changed' },
  newer: /*i18n*/ { id: 'There is a newer one now' },
  unsaved: /*i18n*/ { id: 'The design is not saved yet' },
  site_unsaved: /*i18n*/ { id: 'The DISCOM or the load is not saved' },
  not_signed: /*i18n*/ { id: 'A sign is missing' },
  no_views: /*i18n*/ {
    id: 'A person who can change the design must print the drawings first',
  },
  no_uploads: /*i18n*/ { id: 'New file uploads are paused for your company' },
  late: /*i18n*/ { id: 'It takes longer' },
  offline: /*i18n*/ { id: 'This needs the internet' },
} as const;

const UNSAVED_RATE = /*i18n*/ {
  id: '{count, plural, one {# rate not saved. The paper shows the saved one} other {# rates not saved. The paper shows the saved ones}}',
};

/** The words of a paper that leaves its window, a part of the BOM's own (`studio-bom.ts`): the drawings read them too. */
export function studioBomPapersWords(t: T) {
  const all = Object.fromEntries(
    Object.entries<MessageRef>(PLAIN).map(([key, message]) => [key, t(message)]),
  ) as Record<keyof typeof PLAIN, TranslatedText>;
  return {
    ...all,
    reader: (reader: BomReader) => t(READER[reader].name),
    /** What is on the paper of this reader, and on no other. */
    shows: (reader: BomReader) => t(READER[reader].shows),
    /** "A4": a size has one name in each language. */
    sizeOf: (size: PaperSize): TranslatedText => assembled(size.toUpperCase()),
    making: (use: keyof typeof DOING) => t(DOING[use].making),
    trouble: (why: keyof typeof TROUBLE | 'failed', use: keyof typeof DOING) =>
      t(why === 'failed' ? DOING[use].failed : TROUBLE[why]),
    /** Said where a rate that was typed is not saved: the paper has the one that is. */
    unsavedRate: (count: number) => t(UNSAVED_RATE, { count }),
  };
}

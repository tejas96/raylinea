import { DRAWING_READERS, type DrawingReader } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';

/** The papers of a design that go to one reader together: what their one file is called. */
const TITLE: Readonly<Record<DrawingReader, MessageRef>> = {
  customer: /*i18n*/ { id: 'Papers for the customer' },
  discom: /*i18n*/ { id: 'Papers for the DISCOM' },
  crew: /*i18n*/ { id: 'Papers for the crew' },
  workshop: /*i18n*/ { id: 'Papers for the workshop' },
  engineer: /*i18n*/ { id: 'Papers for the engineer' },
  all: /*i18n*/ { id: 'All papers' },
};

/** A kept paper may name a reader that this release does not know, or none: it is then the office's. */
export const readerNamed = (reader: string | undefined): DrawingReader =>
  DRAWING_READERS.find((each) => each === reader) ?? 'all';

export const paperSetWords = (t: Translator['t']) => ({
  titleFor: (reader: string) => t(TITLE[readerNamed(reader)]),
});

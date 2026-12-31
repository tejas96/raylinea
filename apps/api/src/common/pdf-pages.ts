import { PDFDocument } from 'pdf-lib';

/** One file that goes into a PDF of many, as the store holds it. */
export interface PdfPart {
  readonly contentType: string;
  readonly bytes: Uint8Array;
}

/** A4 in PDF points — the page a photo is set on. */
const A4 = { width: 595.28, height: 841.89 } as const;
/** The margin around a photo on its page. */
const MARGIN = 36;

/**
 * Puts a file behind the pages of a PDF: a PDF's own pages as they are, each in its own size, or a photo on an A4 page
 * of its own, scaled to fit and never enlarged. Throws where the file does not open, and where it is locked: the pages
 * of a locked one (a portal's approval often is) would come out empty.
 */
export async function addPages(to: PDFDocument, part: PdfPart): Promise<void> {
  if (part.contentType === 'application/pdf') {
    const source = await PDFDocument.load(part.bytes);
    const pages = await to.copyPages(source, source.getPageIndices());
    for (const page of pages) to.addPage(page);
    return;
  }
  const image =
    part.contentType === 'image/png'
      ? await to.embedPng(part.bytes)
      : await to.embedJpg(part.bytes);
  const room = { width: A4.width - 2 * MARGIN, height: A4.height - 2 * MARGIN };
  const scale = Math.min(1, room.width / image.width, room.height / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const page = to.addPage([A4.width, A4.height]);
  page.drawImage(image, {
    x: (A4.width - width) / 2,
    y: (A4.height - height) / 2,
    width,
    height,
  });
}

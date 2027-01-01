import { addPages, type PdfPart } from '@raylinea/server/pdf-pages';
import { PDFDocument } from 'pdf-lib';

/** The pack made: its bytes — null when no part gave a page — and how many parts were left out. */
export interface PackMade {
  readonly bytes: Uint8Array | null;
  readonly leftOut: number;
}

/**
 * The handover pack as one PDF: each part in order. A damaged part is left out and counted rather
 * than failing the whole pack; the files stay on the project either way. An empty PDF is no pack.
 */
export async function packPdfOf(parts: readonly PdfPart[]): Promise<PackMade> {
  const pack = await PDFDocument.create();
  let leftOut = 0;
  for (const part of parts) {
    try {
      await addPages(pack, part);
    } catch {
      leftOut += 1;
    }
  }
  return { bytes: pack.getPageCount() === 0 ? null : await pack.save(), leftOut };
}

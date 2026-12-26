/// <reference lib="webworker" />
import type { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { STUDIO_ASSETS } from './assets';

/**
 * What pdf.js takes from a web page, given to it in a worker, which has no page: its decoders, its
 * canvases, its filters and its fonts. Without them a scan stored as a stencil, or one with words
 * beside it, cannot be drawn. pdf.js holds the same for a worker of its own and exports none of it.
 */

/**
 * What pdf.js decodes a scan with when it is stored as a fax page or as JPEG 2000, and its colours: the
 * three decoders of `pdfjs-dist/wasm` and their licences, copied again when that package's version
 * changes.
 */
const DECODERS = `${STUDIO_ASSETS}/pdf/`;

type Sheet = {
  canvas: OffscreenCanvas | null;
  context: OffscreenCanvasRenderingContext2D | null;
};

class WorkerCanvases {
  create(width: number, height: number): Sheet {
    const canvas = new OffscreenCanvas(width, height);
    return { canvas, context: canvas.getContext('2d') };
  }
  reset({ canvas }: Sheet, width: number, height: number) {
    if (canvas === null) return;
    canvas.width = width;
    canvas.height = height;
  }
  destroy(sheet: Sheet) {
    this.reset(sheet, 0, 0);
    sheet.canvas = null;
    sheet.context = null;
  }
  getNoAlphaContext(canvas: OffscreenCanvas) {
    return canvas.getContext('2d', { alpha: false });
  }
}

/** A filter is a page's SVG. For `none` pdf.js works the pixels out itself. */
const none = () => 'none';
class NoFilters {
  readonly addFilter = none;
  readonly addHCMFilter = none;
  readonly addAlphaFilter = none;
  readonly addLuminosityFilter = none;
  readonly addKnockoutFilter = none;
  destroy() {}
}

/** The options `getDocument` takes in a worker. */
export const pdfInWorker = () =>
  ({
    wasmUrl: new URL(DECODERS, self.location.origin).href,
    // Its other way to fetch the decoders reads the page's `document`.
    useWorkerFetch: true,
    CanvasFactory: WorkerCanvases,
    FilterFactory: NoFilters,
    // Of the document it asks the fonts alone.
    ownerDocument: { fonts: self.fonts } as unknown as HTMLDocument,
  }) satisfies Parameters<typeof getDocument>[0];

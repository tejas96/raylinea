import { signsOnSheet } from './drawing-kinds';
import { DRAWING_CODES, type DrawingCode, VIEWS_SHEET } from './drawing-marks';
import { DESIGN_SIGN_KINDS, type DesignSignKind } from './vocabulary';

/** Who a set of drawings is for, which sheets each of them gets, and what a set waits for. */

/** `all`: every drawing, for the office. */
export const DRAWING_READERS = ['customer', 'all'] as const;
export type DrawingReader = (typeof DRAWING_READERS)[number];

/**
 * The drawings that a reader gets, and whether they wait for the signs. A customer gets no drawing before an engineer
 * signed what stands on it; the company's own people may read one that is not signed, and it says so.
 */
const SETS: Readonly<
  Record<DrawingReader, { readonly codes: readonly DrawingCode[]; readonly waits: boolean }>
> = {
  customer: { codes: ['G-01', 'G-03', 'G-05', 'E-01'], waits: true },
  all: { codes: DRAWING_CODES, waits: false },
};

export const drawingsFor = (reader: DrawingReader): readonly DrawingCode[] => SETS[reader].codes;

/** Whether this reader's set has the 3D views. */
export const hasViewsSheet = (reader: DrawingReader): boolean =>
  drawingsFor(reader).includes(VIEWS_SHEET);

/**
 * Why a device keeps no pictures of the 3D for the drawings: its person may not change the design, or their company
 * takes no new file now.
 */
export const VIEWS_BARRED = ['not_theirs', 'no_uploads'] as const;
export type ViewsBarred = (typeof VIEWS_BARRED)[number];

export const waitsForSigns = (reader: DrawingReader): boolean => SETS[reader].waits;

/** Who signed a design, as far as each sign still counts for it. */
export type SignsGiven = Readonly<Record<DesignSignKind, { readonly counts: boolean } | null>>;

/** The signs that a reader's set still waits for. */
export function signsAwaited(reader: DrawingReader, signs: SignsGiven): readonly DesignSignKind[] {
  if (!waitsForSigns(reader)) return [];
  const asked = new Set(drawingsFor(reader).flatMap(signsOnSheet));
  return DESIGN_SIGN_KINDS.filter((kind) => asked.has(kind) && signs[kind]?.counts !== true);
}

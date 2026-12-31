import type { PaperReader } from './design-paper';
import { signsOnSheet } from './drawing-kinds';
import { VIEWS_SHEET } from './drawing-marks';
import {
  DESIGN_SIGN_KINDS,
  type DesignSignKind,
  DRAWING_CODES,
  type DrawingCode,
} from './vocabulary';

/** Who a set of papers is for, which papers each of them gets, and what a set waits for. */

/** `discom`: the power company, and its inspector; `workshop`: who cuts and drills the steel; `all`: every paper, for the office. */
export const DRAWING_READERS = [
  'customer',
  'discom',
  'crew',
  'workshop',
  'engineer',
  'all',
] as const;
export type DrawingReader = (typeof DRAWING_READERS)[number];

/** The papers of a set beside its drawings, in the order that they stand behind them. */
export const PAPERS_BESIDE = ['bom', 'energy', 'basis', 'roof', 'handover'] as const;
export type PaperBeside = (typeof PAPERS_BESIDE)[number];

interface ReaderSet {
  readonly drawings: readonly DrawingCode[];
  readonly beside: readonly PaperBeside[];
  /**
   * A customer gets no drawing before an engineer signed what stands on it; the others may get one that is not
   * signed, and it says so.
   */
  readonly waits: boolean;
  /** Whose BOM it has. */
  readonly bom: PaperReader;
  /** What things cost to buy may stand in it. */
  readonly rates: boolean;
}

/** What each reader gets. A person can leave a paper out, or put another one in. */
const SETS: Readonly<Record<DrawingReader, ReaderSet>> = {
  customer: {
    drawings: ['G-01', 'G-03', VIEWS_SHEET, 'E-01'],
    ...{ beside: ['energy'], waits: true, bom: 'outside', rates: false },
  },
  discom: {
    drawings: ['G-01', 'G-02', 'G-03', 'G-04', 'E-02', 'E-04', 'E-05', 'E-06'],
    ...{ beside: ['bom'], waits: false, bom: 'outside', rates: false },
  },
  crew: {
    drawings: [
      ...(['G-01', 'G-03', 'G-04', VIEWS_SHEET, 'G-06', 'E-03', 'E-04', 'E-05'] as const),
      ...(['E-06', 'E-07', 'E-08', 'S-01', 'S-02', 'S-03', 'S-07'] as const),
    ],
    ...{ beside: ['bom'], waits: false, bom: 'crew', rates: true },
  },
  workshop: {
    drawings: ['S-01', 'S-03', 'S-04', 'S-05'],
    ...{ beside: [], waits: false, bom: 'crew', rates: false },
  },
  engineer: {
    drawings: DRAWING_CODES,
    ...{ beside: ['basis', 'roof'], waits: false, bom: 'office', rates: true },
  },
  all: {
    drawings: DRAWING_CODES,
    ...{ beside: PAPERS_BESIDE, waits: false, bom: 'office', rates: true },
  },
};

export const drawingsFor = (reader: DrawingReader): readonly DrawingCode[] => SETS[reader].drawings;
export const besideFor = (reader: DrawingReader): readonly PaperBeside[] => SETS[reader].beside;
export const bomReaderFor = (reader: DrawingReader): PaperReader => SETS[reader].bom;

/** Whether what things cost to buy may stand in this reader's set: never for a customer, a power company or a workshop. */
export const mayHaveRates = (reader: DrawingReader): boolean => SETS[reader].rates;

/** Whether these drawings have the 3D views. */
export const hasViewsSheet = (drawings: readonly DrawingCode[]): boolean =>
  drawings.includes(VIEWS_SHEET);

/** The numbers that a power company knows a site by, as a person typed them for it; `null`: not known. */
export interface ConnectionNumbers {
  readonly consumer: string | null;
  readonly application: string | null;
}

/** No power company's number is near as long. */
export const CONNECTION_NUMBER_MAX = 40;

/**
 * Why a device keeps no pictures of the 3D for the drawings: its person may not change the design, or their company
 * takes no new file now.
 */
export const VIEWS_BARRED = ['not_theirs', 'no_uploads'] as const;
export type ViewsBarred = (typeof VIEWS_BARRED)[number];

export const waitsForSigns = (reader: DrawingReader): boolean => SETS[reader].waits;

/** Who signed a design, as far as each sign still counts for it. */
export type SignsGiven = Readonly<Record<DesignSignKind, { readonly counts: boolean } | null>>;

/** The signs that a reader's drawings still wait for, whichever of them are asked for. */
export function signsAwaited(reader: DrawingReader, signs: SignsGiven): readonly DesignSignKind[] {
  if (!waitsForSigns(reader)) return [];
  const asked = new Set(drawingsFor(reader).flatMap(signsOnSheet));
  return DESIGN_SIGN_KINDS.filter((kind) => asked.has(kind) && signs[kind]?.counts !== true);
}

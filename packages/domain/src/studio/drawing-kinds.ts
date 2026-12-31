import type { DrawingPage } from './drawing-marks';
import {
  DESIGN_SIGN_KINDS,
  type DesignSignKind,
  DRAWING_CODES,
  type DrawingCode,
} from './vocabulary';

/** What kind of drawing a sheet is: in which group of the set it stands, and whose sign it waits for. */

type Code = DrawingPage['code'];

export const DRAWING_GROUPS = ['layout', 'electrical', 'structure', 'workshop', 'crew'] as const;
export type DrawingGroup = (typeof DRAWING_GROUPS)[number];

/** The sheets that the steel is cut and drilled from, and those that it is put up from. */
const WORKSHOP: readonly Code[] = ['S-03', 'S-04', 'S-05'];
const CREW: readonly Code[] = ['S-02', 'S-07'];

/** A sheet is numbered by its kind: `E-02` is electrical. Of the steel's, some are for who makes it, some for who puts it up. */
export function drawingGroupOf(code: Code): DrawingGroup {
  if (WORKSHOP.includes(code)) return 'workshop';
  if (CREW.includes(code)) return 'crew';
  if (code.startsWith('E-')) return 'electrical';
  return code.startsWith('S-') ? 'structure' : 'layout';
}

const SIGNS: Readonly<Record<DrawingGroup, readonly DesignSignKind[]>> = {
  layout: DESIGN_SIGN_KINDS,
  electrical: ['electric'],
  structure: ['steel'],
  workshop: ['steel'],
  crew: ['steel'],
};

/**
 * What the customer reads waits for both signs. Of the wiring a section shows only boxes that stand on a roof, whose
 * weight the steel's sign covers.
 */
const ALONE: Readonly<Partial<Record<Code, readonly DesignSignKind[]>>> = {
  'E-01': DESIGN_SIGN_KINDS,
  'G-04': SIGNS.structure,
};

/** The signs of a sheet: the wiring and the steel each wait for their own, all else for both. */
export const signsOnSheet = (code: Code): readonly DesignSignKind[] =>
  ALONE[code] ?? SIGNS[drawingGroupOf(code)];

/** Whether a sheet is one of those that the steel is made and put up from: no sign from before them is on one. */
const isToMake = (code: Code): boolean => [...WORKSHOP, ...CREW].includes(code);

/**
 * Whether a sign stands on a sheet that waits for it: one that names its papers is on no other that waits for it alone.
 * One that names none is older than the sheets that the steel is made and put up from, so it is not on them.
 */
export const signStandsOn = (
  code: Code,
  { papers }: { readonly papers?: readonly string[] | undefined },
): boolean => {
  if (signsOnSheet(code).length > 1) return true;
  return papers === undefined ? !isToMake(code) : papers.includes(code);
};

/** The papers of one sign: the sheets that wait for it and for no other. */
export const papersOfSign = (kind: DesignSignKind): readonly DrawingCode[] =>
  DRAWING_CODES.filter((code) => signsOnSheet(code).every((each) => each === kind));

/**
 * The papers that a sign covers: those of its kind that stood on the screen of the person who gave it (`shown`). A
 * device that does not say them is older than the sheets that the steel is made and put up from, and showed none of
 * those.
 */
export const papersSigned = (
  kind: DesignSignKind,
  shown: readonly string[] | undefined,
): readonly DrawingCode[] =>
  papersOfSign(kind).filter((code) =>
    shown === undefined ? !isToMake(code) : shown.includes(code),
  );

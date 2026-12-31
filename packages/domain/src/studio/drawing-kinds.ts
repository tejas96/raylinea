import type { DrawingPage } from './drawing-marks';
import { DESIGN_SIGN_KINDS, type DesignSignKind } from './vocabulary';

/** What kind of drawing a sheet is: in which group of the set it stands, and whose sign it waits for. */

type Code = DrawingPage['code'];

export const DRAWING_GROUPS = ['layout', 'electrical', 'structure'] as const;
export type DrawingGroup = (typeof DRAWING_GROUPS)[number];

/** A sheet is numbered by its kind: `E-02` is electrical. */
export function drawingGroupOf(code: Code): DrawingGroup {
  if (code.startsWith('E-')) return 'electrical';
  return code.startsWith('S-') ? 'structure' : 'layout';
}

const SIGNS: Readonly<Record<DrawingGroup, readonly DesignSignKind[]>> = {
  layout: DESIGN_SIGN_KINDS,
  electrical: ['electric'],
  structure: ['steel'],
};

/** The signs of a sheet: the wiring and the steel each wait for their own; the customer's page and all else for both. */
export const signsOnSheet = (code: Code): readonly DesignSignKind[] =>
  code === 'E-01' ? DESIGN_SIGN_KINDS : SIGNS[drawingGroupOf(code)];

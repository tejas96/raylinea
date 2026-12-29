import type { DrawingPage } from './drawing-marks';
import { DESIGN_SIGN_KINDS, type DesignSignKind } from './vocabulary';

/** What kind of drawing a sheet is: in which group of the set it stands, and whose sign it waits for. */

type Code = DrawingPage['code'];

export const DRAWING_GROUPS = ['layout', 'electrical'] as const;
export type DrawingGroup = (typeof DRAWING_GROUPS)[number];

/** A sheet is numbered by its kind: `E-02` is electrical. */
export const drawingGroupOf = (code: Code): DrawingGroup =>
  code.startsWith('E-') ? 'electrical' : 'layout';

/** The signs of a sheet: the wiring is the electrician's alone; the customer's page and all else wait for both. */
export const signsOnSheet = (code: Code): readonly DesignSignKind[] =>
  drawingGroupOf(code) === 'electrical' && code !== 'E-01' ? ['electric'] : DESIGN_SIGN_KINDS;

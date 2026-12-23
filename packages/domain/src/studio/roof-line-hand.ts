import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { RoofLine } from './roof-line-cut';

/** What the roof step holds of lines on a roof (the pencil plan's 4.1 and 4.3). */

/** A line on a roof, as `roofLinesOf` reads them: the roof's place, then the line's. */
export interface LineRef {
  readonly roof: number;
  readonly line: number;
}

/** Lines that wait loose. */
type Loose = readonly (readonly GroundPoint[])[];

/**
 * One line finished: it waited loose, or it cut the roof — one change — with what waited loose
 * before it and after it, so Undo and Redo of that change bring each back.
 */
export type LineAct =
  | { readonly kind: 'loose' }
  | { readonly kind: 'cut'; readonly before: Loose; readonly after: Loose };

/**
 * The lines traced on a roof this time (the pencil plan's 4.1): those that meet nothing yet wait
 * loose until another line meets them, and go when the pencil stops. `acts`: each line finished,
 * in order, so Undo takes the last one back — a loose line from the drawing, a cut from the
 * design; `undone`: the cuts Undo took back, for Redo.
 */
export interface LinesInHand {
  readonly roof: number;
  readonly loose: Loose;
  readonly acts: readonly LineAct[];
  readonly undone: readonly Extract<LineAct, { kind: 'cut' }>[];
}

/** Undo and Redo walk the design: no line waits for Undo to take from the drawing first. */
export function linesWalk(lines: LinesInHand | undefined): boolean {
  return lines !== undefined && lines.acts.at(-1)?.kind !== 'loose';
}

/**
 * Redo may walk the design while lines are traced: a cut Undo took back waits for it. A loose line
 * traced since drops it, as a new change drops the design's Redo.
 */
export function linesRedo(lines: LinesInHand | undefined): boolean {
  return linesWalk(lines) && (lines?.undone.length ?? 0) > 0;
}

/** The design with a held line's end slid toward a spot; `null` where it may not go. */
export type LineEndMover = (to: GroundPoint) => StudioDocument | null;

/** Why a line may not cut the roof. */
export type RoofLineRefusal = 'too_many_faces';

/** What a finished line did: cut the roof, or wait loose for another line; or why it may not. */
export type RoofLineFinished =
  | {
      readonly kind: 'cut';
      readonly document: StudioDocument;
      /** The lines traced this time that still meet nothing at an end. */
      readonly loose: readonly RoofLine[];
    }
  | { readonly kind: 'loose'; readonly loose: readonly RoofLine[] }
  | { readonly kind: 'refused'; readonly refusal: RoofLineRefusal };

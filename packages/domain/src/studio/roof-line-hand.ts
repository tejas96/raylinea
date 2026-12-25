import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { RoofLine } from './roof-line-cut';
import type { RoofShape } from './roof-material';

/** What the roof step holds of lines on a roof. */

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
 * The lines traced on a roof this time: those that meet nothing yet wait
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

/**
 * A line taken off: the design without it, and the shape the roof stands in where no line is left,
 * `null` where others are. `others`: lines that ended on it cut nothing alone, and went with it.
 */
export interface RoofLineRemoved {
  readonly document: StudioDocument;
  readonly shape: RoofShape | null;
  readonly others: boolean;
}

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

/** What moves the lines on a roof, and the faces they cut; what each makes is the kernel's answer. */
export type RoofLineEvent =
  /** Finish line: the drawing cuts the roof it lands on, by the kernel's answer, or waits loose. */
  | {
      readonly kind: 'finish_line';
      readonly finish: (
        roof: number,
        line: readonly GroundPoint[],
        loose: readonly (readonly GroundPoint[])[],
      ) => RoofLineFinished;
    }
  | { readonly kind: 'pick_line'; readonly line: LineRef | null }
  /** × on the picked line: the design without it, from the kernel. */
  | { readonly kind: 'remove_line'; readonly removed: (line: LineRef) => RoofLineRemoved }
  /** A tap on a face's arrow: the design with it turned to its next side, from the kernel. */
  | {
      readonly kind: 'turn_face';
      readonly roof: number;
      readonly face: number;
      readonly turned: (roof: number, face: number) => StudioDocument;
    };

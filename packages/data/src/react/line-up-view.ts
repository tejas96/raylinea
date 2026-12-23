import type {
  GroundPoint,
  LineUpSheet,
  LineUpSheetLine,
  LineUpStatus,
  SiteLineUp,
} from '@raylinea/domain';
import type { StudioPicture } from './studio-document-state';

/**
 * Line up the picture (RFC "Line up the true-position picture in 2D", board v7): the
 * straight-down picture moved by the line-up in force under the roofs as drawn, the chip's word,
 * the one note, and the short sheet that fixes it.
 */
export interface LineUpScreen {
  /** The chip's word while the straight-down picture shows; `null` where it says none. */
  readonly status: LineUpStatus | null;
  /** Adjust opens the sheet: an editor, on the straight-down picture, with a roof to line up to. */
  readonly canAdjust: boolean;
  readonly sheet: LineUpSheet;
  /** The line under the sheet's title. */
  readonly line: LineUpSheetLine;
  /** The line-up as it shows, live under a drag: the sheet's offset. */
  readonly shown: SiteLineUp;
  /**
   * The 2D photo's move on the ground, east and north; `null` where the picture lies at its own
   * place (the sky picture, your own, a design drawn on the straight-down picture).
   */
  readonly shift: GroundPoint | null;
  /** A hand drags the photo now: it follows with no glide. */
  readonly dragging: boolean;
  /**
   * The note the foot says once: the studio lined it up, it could not, draw a roof first, or
   * another person edits; `null` for none.
   */
  readonly note: 'lined_up' | 'not_lined_up' | 'no_roofs' | 'view_only' | null;
  /** The sky picture Compare lays under the photo; `null` until it is read, or with Compare at 100 %. */
  readonly under: StudioPicture | null;
  /** The tag beside the chip shows: the line-up is still read, or none was found. */
  readonly tagShown: boolean;
  /** The Picture menu offers Line up: an editor, in the top view, with a roof to line up to. */
  readonly canLineUp: boolean;
  /**
   * An editor may line the roofs up from any view — a roof's sheet offers Match a corner — where a
   * line-up moves the map under them.
   */
  readonly mayLineUp: boolean;
  readonly moves: LineUpMoves;
}

export interface LineUpMoves {
  /** Adjust; `match`: straight to Match a corner, from Not lined up's note. */
  open(match: boolean): void;
  /** Done, × or Esc: what was moved stays, and Undo takes it back. */
  close(): void;
  /**
   * Line up, from the Picture menu, or Match a corner (`match`) from a roof's sheet: the
   * straight-down picture, then the sheet once it shows in the top view.
   */
  lineUp(match: boolean): void;
  compare(share: number): void;
  /**
   * An arrow, `screenEast` and `screenNorth` as it points on a view turned `turn` radians: 10 cm
   * that way on the ground, one Undo step each.
   */
  nudge(screenEast: number, screenNorth: number, turn: number): void;
  /** An arrow key, `steps` 10 cm steps (Shift: ten); presses close together are one Undo step. */
  key(screenEast: number, screenNorth: number, turn: number, steps: number): void;
  /** The photo dragged to the line-up `to`: shown while `done` is false, saved once it is. */
  drag(to: GroundPoint, done: boolean): void;
  match(): void;
  /**
   * A tap on the map while Match a corner asks: on the photo, then on the lines — a drawn corner
   * within `reachM` of it is the one meant.
   */
  tapAt(at: GroundPoint | null, reachM: number): void;
  matchCancel(): void;
  back(): void;
  shutNote(): void;
}

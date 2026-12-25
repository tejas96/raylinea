import type {
  GroundBox,
  GroundPoint,
  OwnPictureSay,
  PlanSnap,
  PlanUnit,
  StudioDocument,
} from '@raylinea/domain';
import type { PlanShown, UnitCard } from './own-picture-view';
import type { StudioPicture } from './studio-document-state';
import type { OwnPictureJob, PictureFile } from './use-own-picture';

export interface OwnPictureView {
  readonly job: OwnPictureJob;
  /** The North card: the ground's own picture's turn, open after a photo or a placeless map lands. */
  readonly north: { readonly turnDeg: number } | null;
  readonly plan: PlanShown | null;
  readonly unitCard: UnitCard | null;
  /**
   * What just landed, for the camera to frame once: the plan or your picture's ground, a new object
   * each landing; `null` until one lands.
   */
  readonly landed: { readonly box: GroundBox } | null;
  /** A card of your picture's is open: the studio's job is it (focus). */
  readonly cardOpen: boolean;
  /** What the bar says about your picture now; `null` leaves the bar its own line. */
  readonly say: OwnPictureSay | null;
  /** The line says to draw with the pencil: it waits for the pencil; else it goes by itself. */
  readonly sayWaits: boolean;
  /** The last drawn spot lies on the plan: where, and on its corner or its line, for its tag. */
  readonly planSnap: PlanSnap | null;
}

export interface OwnPictureMoves {
  /**
   * A Turn or See-through slider moved (`done` false: held, drawn, nothing kept) or let go (`done`:
   * one change, one Undo step, one save), as the slider law has it.
   */
  turnPicture(deg: number, done: boolean): void;
  turnPlan(deg: number, done: boolean): void;
  seePlanThrough(percent: number, done: boolean): void;
  /** Undo or Back while a slider is held: what is in hand goes, nothing else; `false` with none. */
  dropInHand(): boolean;
  pickFile(file: PictureFile): void;
  stopReading(): void;
  dismissRefusal(): void;
  closeNorth(): void;
  removePicture(): void;
  pickPlan(picked: boolean): void;
  /**
   * A handle dragged from one spot of the ground to another: the move handle carries the plan, the
   * turn handle turns it about its middle in 5° steps. Drawn there while in hand, kept when `done`;
   * `null` puts it back as it was.
   */
  dragPlan(handle: 'move' | 'turn', from: GroundPoint, to: GroundPoint | null, done: boolean): void;
  lockPlan(locked: boolean): void;
  hidePlan(hidden: boolean): void;
  removePlan(): void;
  pagePlan(by: -1 | 1): void;
  pickUnit(unit: PlanUnit): void;
  closeUnit(): void;
  /** A later frame took the camera: the landing is over, and Home frames the roofs again. */
  landingDone(): void;
  /** A tapped closed outline made into a roof; `false` when it is no roof's shape or meets one. */
  roofFromOutline(line: number): boolean;
  /**
   * A tap on the ground in the top view, for the plan (board 4.3): an outline makes its roof, a tap
   * on the plan picks it, one off a picked plan puts it down. `false`: the plan let the tap through.
   * `beside`: the ground a finger's half-width to its side, so a tap on an outline's line makes its
   * roof; `null`: no reach.
   */
  tapPlan(spot: GroundPoint, beside: GroundPoint | null): boolean;
  /**
   * A spot drawn with the magnet on, onto the plan's nearest corner or line within the magnet's
   * reach (board 4.6); as it was with none near. Its tag names what it lies on.
   */
  snapSpot(spot: GroundPoint | null, magnet: boolean): GroundPoint | null;
}

/** A plan in hand: carried, turned or seen through, each only while it is held. */
export type PlanInHand = Partial<{ at: GroundPoint; turnDeg: number; seeThrough: number }>;

/** Your picture as a held Turn slider has it; the same picture with none held. */
export function pictureTurned(picture: StudioPicture, turnDeg: number | null): StudioPicture {
  if (turnDeg === null || picture.kind !== 'own') return picture;
  return { ...picture, laid: { ...picture.laid, turnDeg } };
}

/** The change, or the design as it is when the value it sets is the one stored: no empty change. */
export function unlessSame(
  present: StudioDocument,
  next: StudioDocument,
  setting: (design: StudioDocument) => number | undefined,
): StudioDocument {
  return setting(next) === setting(present) ? present : next;
}

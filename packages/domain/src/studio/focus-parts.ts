import type { FocusJob } from './focus-job';
import type { StepInHand } from './steps';
import type { UndoSlots } from './undo-slots';
import type { StudioView } from './views';

/** Focus mode's parts and the facts that decide them (`focus.ts`). */

/** What the studio shows of each part. `hidden` steps aside; every other value is on screen. */
export interface FocusParts {
  /**
   * The steps and the save mark in their pill. `mark`: the save mark alone — a roof's sheet keeps
   * it, and any job keeps it for a save that failed.
   */
  readonly stepSwitcher: 'shown' | 'mark' | 'hidden';
  /** The picture button whole, its thumb alone while a job is in hand, or none in 3D. */
  readonly pictureChip: 'shown' | 'thumb' | 'hidden';
  /** The pencil: it draws; `filled` while it draws. */
  readonly pencil: 'shown' | 'filled' | 'hidden';
  /** The Roofs button with the roofs' count, once a roof stands; a reader may open it too. */
  readonly roofs: 'shown' | 'hidden';
  /**
   * The magnet, in the left tool column: while a corner is drawn, and — `picked` — while a roof is picked,
   * for the drags to come. A drag in hand keeps it as it was set (Alt frees one move).
   */
  readonly magnet: 'shown' | 'picked' | 'hidden';
  /** Undo: once it has come (`undoSlotsOf`), while the job uses it. */
  readonly undo: 'shown' | 'hidden';
  /** Redo: once something was undone, and never while drawing, where Undo takes off a corner. */
  readonly redo: 'shown' | 'hidden';
  /** The trash beside Undo that wipes every corner of the drawing. */
  readonly wipe: 'shown' | 'hidden';
  /** The 2D/3D switch: it waits for a roof, as 3D has nothing to show before one stands. */
  readonly layers: 'shown' | 'hidden';
  /** The × at the head's start that closes the 3D view, standing in the 2D switch's stead there. */
  readonly closeThreeD: 'shown' | 'hidden';
  /** Zoom in and Zoom out. */
  readonly zoom: 'shown' | 'hidden';
  /** The north arrow. */
  readonly compass: 'shown' | 'hidden';
  /**
   * The roofs' corner dots, + dots and handles, and the stairs mark. `picked`: the picked roof's, and a
   * lone roof's. `held`: only the roof the job has in hand. The stairs mark shows in both. `hidden`: no
   * roof's and no stairs mark, so a tap or a drag there is the job's own.
   */
  readonly roofHandles: 'picked' | 'held' | 'hidden';
  /**
   * The roofs' lengths: all (the picked roof's from the picture), only the draft's, none, or —
   * the Objects step's Dims — every edge of every roof, to read.
   */
  readonly lengthLabels: 'all' | 'draft' | 'hidden' | 'read';
  /** The bottom bar: status and main button, the slim pill (drawing or typing), the status alone, or none. */
  readonly bottomBar: 'main' | 'drawing' | 'status' | 'hidden';
  /** The LiDAR button in the right column, once a roof stands; LiDAR's own × leaves LiDAR. */
  readonly lidar: 'shown' | 'hidden';
  /** The Sun button, in 3D once a roof stands: with the 2D/3D switch, and alone in LiDAR. */
  readonly sun: 'shown' | 'hidden';
  /** The Road view tool, before the 3D switch in the foot's row: in the top view and the 3D view. */
  readonly road: 'shown' | 'hidden';
  /**
   * The street photo big's Sun tool (board frame 11): it opens the studio's one time strip over the
   * photo; `on` while the strip is open. On a phone the open strip's own × stands in for it.
   */
  readonly roadSun: 'shown' | 'on' | 'hidden';
  /** The small design in the street photo big's corner; it steps aside while the strip has a phone's foot. */
  readonly roadDesign: 'shown' | 'hidden';
  /**
   * The time strip's sun drawn in the design's own scene: in 3D, never in the top view, and not
   * while the street photo big shows it (board frames 11 and 22).
   */
  readonly sceneSun: 'shown' | 'hidden';
  /**
   * Measure's tool (owner 2026-12-11), and the Objects and Panels steps' own tools with it: in every
   * step and view, while nothing else is in hand; on a phone they step aside for what holds the foot
   * alone — Measure's pill, the time strip, the street photo.
   */
  readonly measure: 'shown' | 'hidden';
}

export interface FocusFacts {
  readonly job: FocusJob;
  readonly view: StudioView;
  /** A phone-width screen, where the slider and the keyboard take the low part of the screen. */
  readonly phone: boolean;
  /** The reader may change the design; a reader who may not never starts a job. */
  readonly canEdit: boolean;
  /** At least one roof stands. */
  readonly hasRoof: boolean;
  /** Which of Undo and Redo have come (`undoSlotsOf`). */
  readonly slots: UndoSlots;
  /** LiDAR is on: the 3D view shows the scan, with LiDAR's own head and foot. */
  readonly lidar: boolean;
  /** The time strip is open (the 3D view, LiDAR and the street photo big). */
  readonly sunOpen: boolean;
  /** LiDAR holds the strip open (a wide screen, `lidarHoldsStrip`): the Sun tool has nothing to do. */
  readonly sunHeld: boolean;
  /** Something of LiDAR's holds a phone's foot alone (`lidarHoldsFoot`): Zoom steps aside. */
  readonly lidarFoot: boolean;
  /**
   * The road view (`road-view.ts`), in the top view or the 3D view: closed, the street photo beside the design, or the street
   * photo big. `null` where it is not offered — no key for the map provider's viewer.
   */
  readonly road: 'closed' | 'beside' | 'big' | null;
  /**
   * Saving needs the person — offline, failed, refused or saved first by another: its mark shows
   * whatever the job, until it is put right.
   */
  readonly saveAsks: boolean;
  /** The step in hand; absent, the roof's. */
  readonly step?: StepInHand;
  /** The Objects step shows the roofs' edge lengths (the POC's Dims); absent, it does not. */
  readonly objectsLengths?: boolean;
  /**
   * The step's own part stands open at the foot — the Panels step's card, its picker or another part;
   * the Structure step's card, More or its notes; absent, none does.
   */
  readonly panelsFoot?: boolean;
  /** Measure is the job in hand (`measure.ts`); absent, it is not. */
  readonly measuring?: boolean;
}

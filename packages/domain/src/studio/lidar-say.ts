import { type CompassWay, compassOf } from './compass';
import type { GroundPoint } from './ground';
import type { LidarView } from './site-view';

/**
 * What LiDAR says (LiDAR made simple): one instruction under the head, one note at
 * the foot, and where a roof stands against the scan — each for the moment the person is in, one
 * at a time.
 */

/** The one instruction under the head. */
export type LidarHint =
  | { readonly kind: 'open' }
  | { readonly kind: 'reader' }
  /** The Objects step's opening hint: a tap there picks a thing, never a roof. */
  | { readonly kind: 'things' }
  | { readonly kind: 'things_reader' }
  | { readonly kind: 'now_drag' }
  | { readonly kind: 'moving'; readonly metres: number }
  /** A drag the magnet holds on the scan: let go, and the building sits where the scan sees it. */
  | { readonly kind: 'on_scan' };

/**
 * The one note at the foot: Moved · Undo after a move; or, once per opening, how many roofs the
 * system placed where the scan sees them — a system value, so no Undo.
 */
export type LidarFoot =
  | { readonly kind: 'moved'; readonly metres: number }
  | { readonly kind: 'placed'; readonly count: number }
  /** Sunlight colours the roofs alone: this device is too small for the street (S2.6). */
  | { readonly kind: 'roofs_only' };

/**
 * Where a roof stands against the scan, said only when it needs saying (on the scan, nothing is
 * said, never "matches"): off it — its building's shift to where the scan sees it, and the scan's
 * height for it where that differs — or the scan sees the building farther off than the system
 * reaches, `reachM`, so it is dragged by hand.
 */
export type LidarStatus =
  /** The scan's read of a picked roof fits it poorly: never called a match, and nothing is moved on it. */
  | { readonly kind: 'unclear' }
  /** The scan reads no roof where a picked roof stands. */
  | { readonly kind: 'no_scan_roof' }
  | { readonly kind: 'beyond_reach'; readonly reachM: number }
  | {
      readonly kind: 'off';
      readonly shift: GroundPoint | null;
      readonly scanHeightM: number | null;
    };

export interface LidarMoment {
  readonly view: LidarView;
  /** The scan is in. */
  readonly scanIn: boolean;
  readonly canEdit: boolean;
  /** A roof's sheet is open: its roof may be dragged. */
  readonly sheetOpen: boolean;
  /** How far a drag in hand has moved the roof's building; `null` with none. */
  readonly draggedM: number | null;
  /** A finger holds the roof: the drag may start. */
  readonly holding: boolean;
  /** The drag in hand is held on the scan by the magnet. */
  readonly onScan: boolean;
  /** How far the last move took the building, while its Undo still stands; `null` with none. */
  readonly movedM: number | null;
  /** How many roofs the system placed on the scan this opening, while that is said; `null` with none. */
  readonly placed: number | null;
  /** Sunlight is worked on the roofs alone: a small device (S2.6). */
  readonly roofsOnly: boolean;
  /** What a tap picks in the step in hand, whose own hint is said once; `null`: it only looks. */
  readonly taps: 'roofs' | 'things' | null;
}

/** A move is said to the 10 cm, as its arrows step. */
const DM = 10;
const toDm = (metres: number) => Math.round(metres * DM) / DM;

/** The instruction under the head; `null` when the moment needs none. */
export function lidarHintOf(moment: LidarMoment): LidarHint | null {
  if (!moment.view.on || !moment.scanIn || moment.taps === null) return null;
  return moment.taps === 'things' ? thingsHintOf(moment) : roofHintOf(moment);
}

/** The Objects step's opening hint, said once on a device: a tap there picks a thing. */
const thingsHintOf = (moment: LidarMoment): LidarHint | null =>
  moment.view.thingsTipGone ? null : { kind: moment.canEdit ? 'things' : 'things_reader' };

/** The Roof step's hint: the opening one, said once, or a roof's drag in hand. */
function roofHintOf(moment: LidarMoment): LidarHint | null {
  const { view } = moment;
  // Said once, for a reader as for an editor: the device keeps that it was seen (L1).
  if (!moment.canEdit) return moment.sheetOpen || view.tipGone ? null : { kind: 'reader' };
  if (moment.sheetOpen) {
    if (moment.draggedM !== null) {
      return moment.onScan
        ? { kind: 'on_scan' }
        : { kind: 'moving', metres: toDm(moment.draggedM) };
    }
    return moment.holding ? { kind: 'now_drag' } : null;
  }
  return view.tipGone ? null : { kind: 'open' };
}

/** The message at the foot; `null` when there is none. */
export function lidarFootOf(moment: LidarMoment): LidarFoot | null {
  const { view } = moment;
  if (!view.on || !moment.scanIn) return null;
  if (moment.sheetOpen) {
    return moment.canEdit && moment.movedM !== null && moment.draggedM === null
      ? { kind: 'moved', metres: toDm(moment.movedM) }
      : null;
  }
  if (moment.canEdit && moment.placed !== null) return { kind: 'placed', count: moment.placed };
  // Every viewer is told the street stays uncoloured on this device, reader or editor.
  return view.look === 'sunlight' && moment.roofsOnly ? { kind: 'roofs_only' } : null;
}

/**
 * Where the roof stands; `null` with none picked, before the scan's fits are in, or on the scan.
 * `shift` is its building's, `scanHeightM` the scan's for the roof.
 */
export function lidarStatusOf(input: {
  readonly picked: number;
  readonly fitsIn: boolean;
  /** A picked building sits off where the scan sees it. */
  readonly away: boolean;
  /** A picked flat roof stands at another height than the scan's. */
  readonly heightOff: boolean;
  /** The scan sees a picked building past the reach of Match, this many metres. */
  readonly beyondM: number | null;
  readonly shift: GroundPoint | null;
  readonly scanHeightM: number | null;
  /** A picked roof's read is unclear. */
  readonly unclear: boolean;
  /** The scan reads no roof where a picked roof stands. */
  readonly noScanRoof: boolean;
}): LidarStatus | null {
  if (input.picked === 0 || !input.fitsIn) return null;
  if (input.beyondM !== null) return { kind: 'beyond_reach', reachM: input.beyondM };
  // A read that fits poorly is said first: nothing is moved on it. Off the scan comes next, with
  // the way to it; then a roof the scan reads nothing under.
  if (input.unclear) return { kind: 'unclear' };
  if (!input.away && input.noScanRoof) return { kind: 'no_scan_roof' };
  if (!input.away && !input.heightOff) return null;
  return {
    kind: 'off',
    shift: input.shift,
    scanHeightM: input.heightOff ? input.scanHeightM : null,
  };
}

/** The compass way a shift on the ground points. */
export function compassWayOf(shift: GroundPoint): CompassWay {
  return compassOf((Math.atan2(shift.east, shift.north) * 180) / Math.PI);
}

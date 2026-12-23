import {
  documentOn,
  type GroundPoint,
  groundWayOf,
  type History,
  historyAfter,
  LINE_UP_LIFT_MAX_M,
  LINE_UP_STEP_M,
  type LidarEvent,
  type LidarView,
  roofHeightReset,
  type SightAt,
  type SiteBuilding,
  type SiteLineUp,
  type StudioDocument,
  truePlacesGivenBack,
  truePlacesMoved,
} from '@raylinea/domain';
import {
  type BuildingScanFit,
  type DrawnBuilding,
  draggedOntoScan,
  roofsMoved,
  type ScanTapped,
} from '@raylinea/domain/studio-kernel';
import type { LidarMoves } from './lidar-view';

/**
 * LiDAR's moves (LiDAR made simple): the view's events, and a roof's building moved
 * — each one change of its history, so Undo takes it back, and none at all for a person who may
 * not edit. A tap on a roof opens the studio's own roof sheet, whose rows set its height.
 */

const CM = 100;
const toCm = (metres: number) => Math.round(metres * CM) / CM;
/** A drag shorter than this moved nothing. */
const DRAG_MIN_M = 0.05;
/** One arrow press moves the sheet's building this far. */
const NUDGE_M = 0.1;

export interface LidarHands {
  readonly dispatch: (event: LidarEvent) => void;
  /** LiDAR's view as it stands: the rows open at a phone's foot alone. */
  readonly view: LidarView;
  /** The time strip: on a phone it and the rows never hold the foot together (L24). */
  readonly sun: { readonly closeSun: () => void };
  readonly latest: { current: History<StudioDocument> | null };
  readonly change: (next: History<StudioDocument>) => void;
  readonly editable: boolean;
  readonly buildings: readonly DrawnBuilding[];
  /** The roofs lit, by index: the open sheet's building. */
  readonly picked: readonly number[];
  /** The sheet's building and its fit; `undefined` and `null` with no sheet open. */
  readonly one: DrawnBuilding | undefined;
  /** The roof whose sheet is open; `null` with none. */
  readonly sheet: { readonly index: number } | null;
  readonly oneFit: BuildingScanFit | null;
  /** The studio's own roof sheet opens on roof `index`. */
  readonly openRoof: (index: number) => void;
  /** The studio's roof sheet closes: a tap on open ground. */
  readonly closeRoof: () => void;
  readonly setHolding: (on: boolean) => void;
  readonly setDrag: (by: GroundPoint | null) => void;
  readonly setOnScan: (on: boolean) => void;
  /** The studio's magnet is on: a drag near where the scan sees the building is pulled there. */
  readonly magnet: () => boolean;
  /** The Roof step is in hand; else the Objects step, whose own opening hint a press puts away. */
  readonly roofStep: boolean;
  readonly dragBase: { current: History<StudioDocument> | null };
  /** The last drag's move, and the design it made: said only while that design stands. */
  readonly setMovedM: (
    moved: { readonly metres: number; readonly on: StudioDocument } | null,
  ) => void;
  readonly setMapDrag: (lineUp: SiteLineUp | null) => void;
  readonly site: {
    readonly lineUp: SiteLineUp;
    readonly liftMap: (lift: number) => void;
  };
  readonly undo: () => void;
  /** The roof a line of sight meets on the model. */
  readonly hitAt: (at: SightAt, beside: SightAt) => number | null;
  /** What a line of sight meets on the scan where no drawn roof stands. */
  readonly scanAt: (at: SightAt) => ScanTapped | null;
  /** The scan building whose card shows, or none. */
  readonly setScanTapped: (building: SiteBuilding | null) => void;
}

export function lidarMovesOf(hands: LidarHands): Omit<LidarMoves, 'retryScan'> {
  const { dispatch, latest, editable, picked } = hands;
  const commit = (made: (now: StudioDocument) => StudioDocument) => {
    const now = latest.current;
    if (now === null || !editable) return null;
    const next = made(now.present);
    if (next === now.present) return null;
    hands.change(historyAfter(now, next));
    // The design as kept: a change may keep each roof's place on the other pictures, a new object.
    return latest.current?.present ?? next;
  };
  // The sheet's building moves by its roofs on the ground; what stands on them goes with them. It
  // moves at its straight-down place alone: the picture shown, and its place there, stay (M3).
  const roots = () => hands.one?.roofs ?? picked;
  const moveBy = (by: GroundPoint) =>
    commit((now) => {
      const moved = roofsMoved(documentOn(now, 'straight_down'), roots(), by);
      return moved.fault === null ? truePlacesMoved(now, moved.document.roofs) : now;
    });
  // A drag let go: the move kept, said only for a move that happened, and only until the next change.
  const dragEnded = (shift: GroundPoint) => {
    hands.dragBase.current = null;
    hands.setDrag(null);
    const metres = Math.hypot(shift.east, shift.north);
    if (metres < DRAG_MIN_M) return;
    const next = moveBy(shift);
    hands.setMovedM(next === null ? null : { metres: toCm(metres), on: next });
  };
  const nudge = (way: GroundPoint) => {
    const reach = Math.hypot(way.east, way.north) || 1;
    moveBy({
      east: toCm((way.east / reach) * NUDGE_M),
      north: toCm((way.north / reach) * NUDGE_M),
    });
    hands.setMovedM(null);
  };
  // A roof tapped opens its sheet; on a phone the rows at the foot close for it.
  const tapRoof = (index: number) => {
    hands.setScanTapped(null);
    if (!hands.buildings.some((one) => one.members.includes(index))) return;
    dispatch({ kind: 'roof_tapped' });
    hands.openRoof(index);
  };
  return {
    toggle: (rowsAtFoot) => dispatch({ kind: 'toggle', rowsAtFoot }),
    off: () => dispatch({ kind: 'off' }),
    look: (look) => dispatch({ kind: 'look', look }),
    compare: (share) => dispatch({ kind: 'compare', share }),
    // One thing at a phone's foot (L24): the rows opening close the strip.
    rows: (open) => {
      if (open && hands.view.on && hands.view.rowsAtFoot) hands.sun.closeSun();
      dispatch({ kind: 'rows', open });
    },
    rowsPlace: (atFoot) => dispatch({ kind: 'rows_place', atFoot }),
    tapRoof,
    // A tap on a roof opens its sheet, as does one on the scan's building a roof stands on; one on
    // a scan building with no roof drawn shows its card; a tap on open ground puts both away.
    tapAt: (at, beside) => {
      const index = hands.hitAt(at, beside);
      const scan = index === null ? hands.scanAt(at) : null;
      const roof = index ?? (scan?.kind === 'roof' ? scan.index : null);
      if (roof !== null) {
        tapRoof(roof);
        return;
      }
      hands.closeRoof();
      hands.setScanTapped(scan?.kind === 'building' ? scan.building : null);
    },
    closeScan: () => hands.setScanTapped(null),
    pickedAt: (at, beside) => {
      const index = hands.hitAt(at, beside);
      return index !== null && picked.includes(index) ? index : null;
    },
    pressed: () => dispatch({ kind: 'pressed', things: !hands.roofStep }),
    why: (shown) => dispatch({ kind: 'why', shown }),
    arrow: (screenEast, screenNorth, turn) => {
      if (!editable || picked.length === 0) return false;
      nudge(groundWayOf(screenEast, screenNorth, turn));
      return true;
    },
    holding: hands.setHolding,
    drag: (by, done) => {
      if (!editable || picked.length === 0) return;
      if (hands.dragBase.current === null) hands.dragBase.current = latest.current;
      // The magnet pulls the building onto where the scan sees it, once near.
      const fit = hands.oneFit?.shift ?? null;
      // A press with no move, or a cancel, moves nothing: the magnet acts on a real drag alone.
      const moved = Math.hypot(by.east, by.north) >= DRAG_MIN_M;
      const pulled = draggedOntoScan(
        { east: toCm(by.east), north: toCm(by.north) },
        fit,
        moved && hands.magnet(),
      );
      const shift = pulled.by;
      hands.setOnScan(pulled.onScan && !done);
      if (!done) {
        hands.setDrag(shift);
        return;
      }
      dragEnded(shift);
    },
    liftMap: (lift, done) => {
      if (!editable) return;
      const step = Math.round(lift / LINE_UP_STEP_M) * LINE_UP_STEP_M;
      const kept = Math.max(-LINE_UP_LIFT_MAX_M, Math.min(LINE_UP_LIFT_MAX_M, step));
      // At the lift it stands at, nothing is held and nothing saved, as for a roof's height.
      const same = Math.abs(kept - hands.site.lineUp.lift) < LINE_UP_STEP_M / 2;
      if (!done) {
        hands.setMapDrag(same ? null : { ...hands.site.lineUp, lift: kept });
        return;
      }
      hands.setMapDrag(null);
      if (!same) hands.site.liftMap(lift);
    },
    // One change: the building's place and the roof's height are the system's again; the next
    // fits and reads put them on the scan.
    backToAutomatic: () => {
      const { sheet, one } = hands;
      if (sheet === null || one === undefined) return;
      commit((now) => {
        const ids = one.members.flatMap((at) =>
          now.roofs[at] === undefined ? [] : [now.roofs[at].id],
        );
        const back = truePlacesGivenBack(now, ids);
        const own = now.roofs[sheet.index]?.height?.setBy === 'person';
        return own ? roofHeightReset(back, sheet.index) : back;
      });
      hands.setMovedM(null);
    },
    undoMove: () => {
      hands.setMovedM(null);
      hands.undo();
    },
  };
}

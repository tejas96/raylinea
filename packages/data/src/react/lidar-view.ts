import type { SkyPicturePiece } from '@raylinea/contracts';
import type {
  GroundPoint,
  LidarFoot,
  LidarGap,
  LidarHint,
  LidarLook,
  LidarStatus,
  LidarView,
  lidarPinsLaidOf,
  RoofName,
  ScanHeightRead,
  SightAt,
  SiteLineUp,
  SunFigure,
} from '@raylinea/domain';

/** LiDAR's view model: what its hook assembles for the studio's screen. */

/**
 * Where the scan stands: in, on its way, unreached on the first open, its maths broken (a retry
 * asks again), or none at this place.
 */
export type LidarScan = 'coming' | 'in' | 'unreached' | 'failed' | 'none';

/** The scan on its way, or not opened (failed, offline): one line holds a phone's foot (L28). */
export const lidarScanWaits = (scan: LidarScan): boolean =>
  scan === 'coming' || scan === 'failed' || scan === 'unreached';

/** A pin on a drawn roof — the screen reads its top from the model — and its share of the sun. */
export interface LidarPin {
  readonly index: number;
  /** Where it stands on its roof's top: off a smaller roof standing on it, which has its own. */
  readonly spot: GroundPoint;
  /** Its sun a year in Sunlight's one unit (kWh/kWp, else the share); `null` until it comes. */
  readonly sun: SunFigure | null;
  readonly picked: boolean;
  /** The system could not place it (unclear, no scan roof, far): the warning mark, "Off the scan". */
  readonly warn: boolean;
  /** The ground it stands on: its pin says its height above it, not above the datum. */
  readonly groundM: number;
  /** Its height against the scan, which Compare's pin says (L7); `null` with nothing to say. */
  readonly gap: LidarGap | null;
}

export interface LidarMoves {
  /** The LiDAR button: on, its rows at a phone's foot closed; or off. */
  toggle(rowsAtFoot: boolean): void;
  /** × in the head. */
  off(): void;
  look(look: LidarLook): void;
  /** Compare: the share of the view that shows the drawn roofs (`COMPARE_DRAWN` all of it). */
  compare(share: number): void;
  /** A phone's rows opened at the foot, or closed. */
  rows(open: boolean): void;
  /** The screen's width: on a phone the rows wait at the foot. */
  rowsPlace(atFoot: boolean): void;
  /** A tap on drawn roof `index` in the 3D view: the studio's own roof sheet opens on it. */
  tapRoof(index: number): void;
  /**
   * A tap on the 3D, its line of sight read at any height (`SightAt`): the roof it meets opens its
   * sheet; a scan building a roof stands on opens that roof's; one with no roof drawn shows its card.
   */
  tapAt(at: SightAt, beside: SightAt): void;
  /** The scan building's card closes. */
  closeScan(): void;
  /** The lit roof under a press, which a drag then moves with its building; `null` for none. */
  pickedAt(at: SightAt, beside: SightAt): number | null;
  /** The first press on the view. */
  pressed(): void;
  /** Where the place has no height data: the dimmed button's tap says why; × puts it away. */
  why(shown: boolean): void;
  /**
   * An arrow key, `screenEast` and `screenNorth` as it points on a view turned `turn` radians: with
   * a roof's sheet open for a person who may edit, one step of its building that way, and `true`;
   * else nothing, and `false`, so the key is the map's.
   */
  arrow(screenEast: number, screenNorth: number, turn: number): boolean;
  /** A finger holds the roof (phone): the drag may start. */
  holding(on: boolean): void;
  /** The sheet's building dragged `by` metres from where the drag began; `done` once it ends. */
  drag(by: GroundPoint, done: boolean): void;
  /** Scan height at `lift` metres: shown while held, kept once `done`. */
  liftMap(lift: number, done: boolean): void;
  /** Back to automatic: the sheet's building's place and its roof's height go back to the system. */
  backToAutomatic(): void;
  /** The foot's Undo. */
  undoMove(): void;
  /** The scan's maths broke: ask again. */
  retryScan(): void;
}

/** The scan as one indexed mesh: x, y, z per vertex (x east, y up, z south), its normals, its triangles. */
export interface LidarMesh {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly indices: Uint32Array;
}

/**
 * Where the scan is pressed flat to the model's ground (domain's map cut, the one rule the shade
 * numbers cut by): inside `outline`, and within `reachM` of it where it stands no higher than
 * `keepUpToM`, metres over the model's ground; a taller neighbour there stays.
 */
export interface LidarCut {
  readonly outline: readonly GroundPoint[];
  readonly reachM: number;
  readonly keepUpToM: number;
  /** Everything inside the outline goes; else, inside it too, only what stands to `keepUpToM`. */
  readonly allInside: boolean;
  /** The scan's buildings it never cuts, where the scan lies now (`RoofCut.spares`). */
  readonly spares: readonly (readonly GroundPoint[])[];
}

/** The scan's cuts: under the drawn roofs, and under each found thing turned to cast no shade. */
export interface LidarCuts {
  readonly roofs: readonly LidarCut[];
  readonly shade: readonly LidarCut[];
}

export interface LidarScreen {
  readonly view: LidarView;
  readonly scan: LidarScan;
  /** The scan's mesh, built off the page's thread once LiDAR is on; `null` until it is. */
  readonly mesh: LidarMesh | null;
  /** Where the scan lies: the map's line-up, or where a drag on the 3D holds it now. */
  readonly lineUp: SiteLineUp;
  /** The straight-down photo the scan wears; `null` until it is in. */
  readonly photo: readonly SkyPicturePiece[] | null;
  readonly canEdit: boolean;
  /** The roofs lit: the open sheet's building for an editor, its one roof for a reader. */
  readonly picked: readonly number[];
  /** The roof whose sheet is open, against the scan; `null` with none open. */
  readonly sheet: LidarSheet | null;
  /** A scan building tapped that no roof is drawn on; `null` with none. */
  readonly scanCard: LidarScanCard | null;
  readonly hint: LidarHint | null;
  readonly foot: LidarFoot | null;
  readonly pins: readonly LidarPin[];
  /** Where the pins stand on the screen (L6): the screen measures, this decides. */
  readonly layPins: typeof lidarPinsLaidOf;
  readonly moves: LidarMoves;
}

/** A scan building no roof is drawn on, tapped: its height from the ground as the scan reads it. */
export interface LidarScanCard {
  /** `null` where the scan reads no roof on it. */
  readonly read: ScanHeightRead | null;
}

/** The roof whose sheet is open, against the scan: what LiDAR's sheet says beside its rows. */
export interface LidarSheet {
  readonly index: number;
  readonly name: RoofName;
  /** What Move moves: the roof alone, or its building when the building has more than one roof. */
  readonly moves: 'roof' | 'building';
  /** A sloped roof is a slope, not one height: its height stays as drawn. */
  readonly flat: boolean;
  readonly heightM: number;
  /** A sloped roof: the scan's low and high in it; `null` where the scan has no roof there. */
  readonly range: { readonly lowM: number; readonly highM: number } | null;
  /** The scan's height where the roof stands; `null` where it reads no roof. */
  readonly scanM: number | null;
  /**
   * Its sun a year, before system losses (S2.6), in Sunlight's one figure — kWh per kWp with its
   * share, else the share; `null` in another look, or until its sunlight comes.
   */
  readonly sun: SunFigure | null;
  /** `null` before the scan's fits are in, or on the scan. */
  readonly status: LidarStatus | null;
  /** Its place or its height is the person's: "Back to automatic" hands both to the system. */
  readonly mine: boolean;
}

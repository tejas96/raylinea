import type { StudioDocument } from './document';
import { foundThingsLinedUp } from './found-things';
import type { GroundPoint } from './ground';
import { LINE_UP_LIFT_MAX_M, LINE_UP_STEP_M, type SiteLineUp } from './site-data';

/**
 * LiDAR (the LiDAR board): Google's height map as a lit 3D scan in the studio's own 3D
 * view, with the person's drawn roofs on it. One look of three — Photo, Heights, Sunlight — Compare
 * (the drawn roofs against the scan) and Scan height as two thin rows, the time strip; a tap on a
 * roof opens the studio's own roof sheet. This file holds the view's state and the map's line-up;
 * the scan's maths is the kernel's (`roof-buildings.ts`). None of it is kept in the design.
 */

export const LIDAR_LOOKS = ['photo', 'heights', 'sunlight'] as const;
export type LidarLook = (typeof LIDAR_LOOKS)[number];

/** Compare's end where the drawn roofs stand whole: LiDAR always opens there. */
export const COMPARE_DRAWN = 1;
/** Compare's step on its row, as a share of the view. */
export const COMPARE_STEP = 0.05;
const PER_CENT = 100;

export interface LidarView {
  readonly on: boolean;
  readonly look: LidarLook;
  /**
   * Compare, as the share of the view's width that shows the drawn roofs: `COMPARE_DRAWN` the drawn
   * roofs whole, 0 the scan alone with each drawn roof as an outline; between, a line crosses the view.
   */
  readonly compare: number;
  /** On a phone, Compare and Scan height hold the foot. A wide screen shows them always: no fold. */
  readonly rows: boolean;
  /**
   * A phone-width screen: the rows open at the foot on demand, and the time strip waits for the Sun
   * tool; on a wide screen the rows stand at the top's end and the strip comes with LiDAR.
   */
  readonly rowsAtFoot: boolean;
  /** The opening hint is gone: pressed once, or seen before on this device. */
  readonly tipGone: boolean;
  /** The Objects step's own opening hint (a tap picks a thing there) is gone, as `tipGone`. */
  readonly thingsTipGone: boolean;
  /** Where the place has no height data, a tap on the dimmed button says why until put away. */
  readonly why: boolean;
}

/** LiDAR as the studio opens: off, Photo first (R2), the drawn roofs whole, the rows closed. */
export const LIDAR_START: LidarView = {
  on: false,
  look: 'photo',
  compare: COMPARE_DRAWN,
  rows: false,
  rowsAtFoot: false,
  tipGone: false,
  thingsTipGone: false,
  why: false,
};

/**
 * LiDAR holds the time strip open (board frame 13): on a wide screen, where the strip stands beside
 * the tools, it comes with LiDAR and goes with it. On a phone, where the strip has the foot alone,
 * LiDAR opens without it and its Sun tool opens it (frame 15).
 */
export const lidarHoldsStrip = (view: LidarView): boolean => view.on && !view.rowsAtFoot;

/**
 * Something of LiDAR's holds a phone's foot alone (L25, L28): its rows, or the scan's waiting,
 * failed or offline line (`scanWaits`). The foot's other controls — Zoom — step aside for it.
 */
export const lidarHoldsFoot = (view: LidarView, scanWaits: boolean): boolean =>
  view.on && view.rowsAtFoot && (view.rows || scanWaits);

export type LidarEvent =
  /** The LiDAR button: on, its rows closed (a phone opens them on demand); or off. */
  | { readonly kind: 'toggle'; readonly rowsAtFoot: boolean }
  /** × in the head, or the top view: LiDAR is 3D only. */
  | { readonly kind: 'off' }
  | { readonly kind: 'look'; readonly look: LidarLook }
  /** Compare's row or its line's grip, as a share of the view. */
  | { readonly kind: 'compare'; readonly share: number }
  /** A phone's sliders tool opens the rows; their × closes them. */
  | { readonly kind: 'rows'; readonly open: boolean }
  /** The screen's width changed: on a phone the rows wait at the foot, else they stand at the top's end. */
  | { readonly kind: 'rows_place'; readonly atFoot: boolean }
  /** A tap on a roof opens its sheet: on a phone the rows at the foot close for it. */
  | { readonly kind: 'roof_tapped' }
  /** Esc, or the phone's back, once a roof's sheet is closed: the rows close first, then LiDAR goes off. */
  | { readonly kind: 'back' }
  /** The first press on the view: the opening hint goes — the Objects step's own, in that step. */
  | { readonly kind: 'pressed'; readonly things: boolean }
  /** A tap on the dimmed button where the place has no height data: it says why, or stops. */
  | { readonly kind: 'why'; readonly shown: boolean };

type On<K extends LidarEvent['kind']> = (
  view: LidarView,
  event: Extract<LidarEvent, { kind: K }>,
) => LidarView;

// Off closes the rows and puts Compare back on the drawn roofs: LiDAR always opens there (L22).
const off = (view: LidarView): LidarView =>
  view.on || view.rows || view.compare !== COMPARE_DRAWN
    ? { ...view, on: false, rows: false, compare: COMPARE_DRAWN }
    : view;

const ON: { readonly [K in LidarEvent['kind']]: On<K> } = {
  toggle: (view, event) =>
    view.on ? off(view) : { ...view, on: true, rows: false, rowsAtFoot: event.rowsAtFoot },
  off,
  look: (view, event) => (view.look === event.look ? view : { ...view, look: event.look }),
  // Kept to its steps, so the line's grip lands where the row's slider would, the ends included.
  compare: (view, event) => {
    const stepped = Math.round(event.share / COMPARE_STEP) * COMPARE_STEP;
    const share = Math.min(COMPARE_DRAWN, Math.max(0, Math.round(stepped * PER_CENT) / PER_CENT));
    return share === view.compare ? view : { ...view, compare: share };
  },
  // The rows open at a phone's foot alone: a wide screen shows them always (L23).
  rows: (view, event) =>
    !view.on || !view.rowsAtFoot || view.rows === event.open ? view : { ...view, rows: event.open },
  rows_place: (view, event) =>
    view.rowsAtFoot === event.atFoot ? view : { ...view, rowsAtFoot: event.atFoot, rows: false },
  roof_tapped: (view) => (view.rows ? { ...view, rows: false } : view),
  back: (view) => (view.rows ? { ...view, rows: false } : off(view)),
  pressed: (view, event) => {
    if (event.things) return view.thingsTipGone ? view : { ...view, thingsTipGone: true };
    return view.tipGone ? view : { ...view, tipGone: true };
  },
  why: (view, event) => (view.why === event.shown ? view : { ...view, why: event.shown }),
};

/** The view after one event; the same object when the event changes nothing. */
export function lidarViewAfter(view: LidarView, event: LidarEvent): LidarView {
  return (ON[event.kind] as On<typeof event.kind>)(view, event as never);
}

const NO_LINE_UP: SiteLineUp = { east: 0, north: 0, lift: 0 };
const toStep = (metres: number) => Math.round(metres / LINE_UP_STEP_M) * LINE_UP_STEP_M;
const clamp = (metres: number, max: number) => Math.max(-max, Math.min(max, toStep(metres)));

/**
 * The line-up in force: the person's, else the studio's own (`automatic`, from the straight-down
 * picture's edges), else none — the map where the data laid it.
 */
export function lineUpOf(document: StudioDocument, automatic: SiteLineUp | null): SiteLineUp {
  return document.site?.lineUp ?? automatic ?? NO_LINE_UP;
}

/** A point of the map where the person's line-up moved it. */
export function linedUp<P extends GroundPoint>(point: P, lineUp: SiteLineUp): P {
  return { ...point, east: point.east + lineUp.east, north: point.north + lineUp.north };
}

/** The map lifted or lowered to `lift` metres, kept to its 10 cm steps and its ±3 m. */
export function lineUpLifted(
  document: StudioDocument,
  lift: number,
  automatic: SiteLineUp | null,
): StudioDocument {
  const now = lineUpOf(document, automatic);
  return withLineUp(document, { ...now, lift: clamp(lift, LINE_UP_LIFT_MAX_M) }, automatic);
}

/**
 * The map moved `steps` 10 cm steps the way an arrow points on the screen — one for an arrow, ten
 * for Shift and an arrow key: `way` is that arrow's way on the ground, as the camera turns it, so
 * the arrows read right in any view.
 */
export function lineUpNudged(
  document: StudioDocument,
  way: GroundPoint,
  automatic: SiteLineUp | null,
  steps = 1,
): StudioDocument {
  const now = lineUpOf(document, automatic);
  const reach = Math.hypot(way.east, way.north) || 1;
  const by = steps * LINE_UP_STEP_M;
  return withLineUp(
    document,
    {
      ...now,
      east: toStep(now.east + (way.east / reach) * by),
      north: toStep(now.north + (way.north / reach) * by),
    },
    automatic,
  );
}

/**
 * The map dragged on the 3D or the photo in 2D: moved to `east`, `north` metres, kept to its 10 cm
 * steps; its height stays.
 */
export function lineUpDragged(
  document: StudioDocument,
  to: GroundPoint,
  automatic: SiteLineUp | null,
): StudioDocument {
  const now = lineUpOf(document, automatic);
  return withLineUp(
    document,
    {
      ...now,
      east: toStep(to.east),
      north: toStep(to.north),
    },
    automatic,
  );
}

/** Back to automatic: the person's line-up goes, and what was found on the map follows it. */
export function lineUpCleared(
  document: StudioDocument,
  automatic: SiteLineUp | null,
): StudioDocument {
  if (document.site?.lineUp === undefined) return document;
  const { lineUp: was, ...site } = document.site;
  return { ...foundThingsLinedUp(document, was, automatic ?? NO_LINE_UP), site };
}

/** The map lined up as said, and what was found on it with it. A line-up back where the studio lays the map by itself is no line-up of the person's. */
function withLineUp(
  document: StudioDocument,
  lineUp: SiteLineUp,
  automatic: SiteLineUp | null,
): StudioDocument {
  const own = automatic ?? NO_LINE_UP;
  const near = (a: number, b: number) => Math.abs(a - b) < LINE_UP_STEP_M / 2;
  const still =
    near(lineUp.east, own.east) && near(lineUp.north, own.north) && near(lineUp.lift, own.lift);
  if (still) return lineUpCleared(document, automatic);
  const was = document.site?.lineUp;
  const same =
    was !== undefined &&
    near(was.east, lineUp.east) &&
    near(was.north, lineUp.north) &&
    near(was.lift, lineUp.lift);
  if (same) return document;
  const things = foundThingsLinedUp(document, lineUpOf(document, automatic), lineUp);
  return { ...things, site: { ...document.site, lineUp } };
}

/** The key's two ends: the low and the high of the map near the roofs, in metres above the ground. */
export function heightKeyOf(heights: readonly number[]): { lowM: number; highM: number } | null {
  const known = heights.filter((h) => Number.isFinite(h)).sort((a, b) => a - b);
  if (known.length === 0) return null;
  const at = (share: number) => known[Math.round(share * (known.length - 1))] as number;
  // The lowest twentieth and the highest hundredth are left out: a pit, a mast.
  const lowM = Math.max(0, Math.floor(at(KEY_LOW_SHARE)));
  const highM = Math.max(lowM + 1, Math.ceil(at(KEY_HIGH_SHARE)));
  return { lowM, highM };
}

const KEY_LOW_SHARE = 0.05;
const KEY_HIGH_SHARE = 0.99;

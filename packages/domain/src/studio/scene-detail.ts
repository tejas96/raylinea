/**
 * How much detail the 3D view draws (*Look and motion*, G034): a weak phone shows less
 * detail and the same numbers. The view starts at full detail, a step lower on a small device, and
 * steps down once more each time it draws slowly while it moves — the models' own motion is the
 * first thing given up (`still`), before any pixel or shadow; it never steps back up while it
 * is open, so it never flickers between two looks. Only the drawing changes: every value, mark and
 * tag the view shows stays as it is.
 */

export const SCENE_DETAILS = ['full', 'still', 'lighter', 'light'] as const;
export type SceneDetail = (typeof SCENE_DETAILS)[number];

/**
 * What each detail draws: the most pixels per CSS pixel, the sun's shadow map, and LiDAR's scan
 * see-through (two draws of it) or solid (one) — a device that cannot keep up keeps the scan solid
 * (the LiDAR board, L9). The shadow map is never under 1024: at 512 a map pixel is 7–25 cm as the
 * view fits the map, and roof shadows matched the true shadow 79–87% against 89–93% at 1024.
 * `lighter` already draws 1024 on every small device, so `light` never needs more memory than it
 * opened with. A shadow's edge is soft at every detail: read hard, it is a row of teeth as wide as
 * a map pixel.
 */
export interface SceneDetailLook {
  readonly maxPixelRatio: number;
  readonly shadowMapPx: number;
  readonly seeThroughScan: boolean;
  /** The models' own motion plays (a rotor, a fan, leaves): at full detail only. */
  readonly motion: boolean;
  /** The ground keeps half as many picture tiles in memory. */
  readonly fewerTiles: boolean;
}

export const SCENE_DETAIL_LOOK: Record<SceneDetail, SceneDetailLook> = {
  full: {
    maxPixelRatio: 2,
    shadowMapPx: 2048,
    seeThroughScan: true,
    motion: true,
    fewerTiles: false,
  },
  still: {
    maxPixelRatio: 2,
    shadowMapPx: 2048,
    seeThroughScan: true,
    motion: false,
    fewerTiles: false,
  },
  lighter: {
    maxPixelRatio: 1.5,
    shadowMapPx: 1024,
    seeThroughScan: true,
    motion: false,
    fewerTiles: true,
  },
  light: {
    maxPixelRatio: 1,
    shadowMapPx: 1024,
    seeThroughScan: false,
    motion: false,
    fewerTiles: true,
  },
};

/** What the device says of itself, where it says it: its processor cores and its memory. */
export interface DeviceHints {
  readonly cores: number | null;
  readonly memoryGb: number | null;
}

/** A device with this few cores, or this little memory in gigabytes, starts a step lower. */
export const SMALL_DEVICE_CORES = 4;
export const SMALL_DEVICE_MEMORY_GB = 4;

/** The detail the view opens at: full, or a step lower on a device that says it is small. */
export function sceneDetailAtStart({ cores, memoryGb }: DeviceHints): SceneDetail {
  const fewCores = cores !== null && cores <= SMALL_DEVICE_CORES;
  const littleMemory = memoryGb !== null && memoryGb <= SMALL_DEVICE_MEMORY_GB;
  return fewCores || littleMemory ? 'lighter' : 'full';
}

/**
 * Sunlight on the whole street, or on the roofs alone (S2.6): a small device — the
 * one the view opens a step lower on — works the roofs alone and says so; the street's colours
 * would keep it busy for many seconds.
 */
export function sunlightOnStreet(hints: DeviceHints): boolean {
  return sceneDetailAtStart(hints) === 'full';
}

/** A frame that held the screen longer than this is a page put to sleep, not a slow drawing. */
export const MOVING_FRAME_MAX_MS = 250;
/** Frames that hold the screen longer than this, in the middle, are a view that cannot keep up: under 25 a second. */
export const SLOW_FRAME_MS = 40;
/** How many frames are judged at a time. */
export const FRAMES_JUDGED = 30;

/** The frames that say how fast the view draws: one held longer is the page asleep. */
export function movingFrames(heldMs: readonly number[]): number[] {
  return heldMs.filter((held) => held > 0 && held <= MOVING_FRAME_MAX_MS);
}

/**
 * The detail after a run of moving frames: a step lower where the middle frame of the last
 * `FRAMES_JUDGED` is slow, else as it was. Fewer frames than that say nothing yet.
 */
export function sceneDetailAfter(now: SceneDetail, movingMs: readonly number[]): SceneDetail {
  if (movingMs.length < FRAMES_JUDGED) return now;
  const judged = [...movingMs.slice(-FRAMES_JUDGED)].sort((a, b) => a - b);
  const middle = judged[Math.floor(judged.length / 2)] ?? 0;
  if (middle <= SLOW_FRAME_MS) return now;
  return SCENE_DETAILS[Math.min(SCENE_DETAILS.indexOf(now) + 1, SCENE_DETAILS.length - 1)] ?? now;
}

/**
 * The view's detail as it stands, and the frames drawn since it was last judged. `rested`: the
 * view has come to rest once since it opened.
 */
export interface SceneDetailState {
  readonly detail: SceneDetail;
  readonly moving: readonly number[];
  readonly rested: boolean;
}

/** The view as it opens: at the detail the device's hints give it, with no frame drawn yet. */
export const sceneDetailStart = (hints: DeviceHints): SceneDetailState => ({
  detail: sceneDetailAtStart(hints),
  moving: [],
  rested: false,
});

/**
 * A frame drawn, which held the screen for `heldMs`: it is judged with the ones before it; a step
 * lower starts the judging again, as the frames before it were drawn at more detail. It is the
 * frame's own cost, never the time since the frame before: a view that draws on demand is as slow
 * as the hand that moves it. Nothing is judged until the view has rested once: the flight that
 * opens it draws while its shaders compile and its picture arrives.
 */
export function sceneDetailHeard(state: SceneDetailState, heldMs: number): SceneDetailState {
  const frames = movingFrames([heldMs]);
  if (frames.length === 0) return state.rested ? state : { ...state, rested: true };
  if (!state.rested) return state;
  const moving = [...state.moving, ...frames].slice(-FRAMES_JUDGED);
  const detail = sceneDetailAfter(state.detail, moving);
  return { detail, moving: detail === state.detail ? moving : [], rested: true };
}

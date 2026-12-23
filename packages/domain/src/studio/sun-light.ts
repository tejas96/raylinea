import { FIRST_LIGHT_DEG, SUN_HORIZON_DEG, sunIsUp } from './site-sun';

/**
 * The sky and the light by the sun's height (S2.3, the sun board): a real sky by the
 * hour, warm near the horizon when the sun is low, a dusk after it sets (R17); the sun's light warm
 * and long when low, white when high (R13); and never a black scene — the sky's light keeps a floor
 * so every roof can be read with the sun low or gone (H9). The scene mixes the colours; these are
 * the shares it mixes by.
 */

/** The four skies of a day, each a horizon colour and a zenith colour (`scene-sky-*`). */
export type SkyPhase = 'dawn' | 'day' | 'dusk' | 'night';

/**
 * A sky between the low sky (dawn's in the morning, dusk's in the evening, blended by `morning`)
 * and `to` — the day's over the horizon, the night's under it.
 */
export interface SceneSky {
  readonly to: 'day' | 'night';
  /** How far the horizon's colour has gone from the low sky to `to`. */
  readonly share: number;
  /**
   * How far the zenith's colour has gone: ahead of the horizon's, as a real sky is — deep blue
   * overhead while the horizon is still warm.
   */
  readonly high: number;
  /**
   * How warm the horizon is on the sun's side, 0 to 1: full with the sun on the horizon, gone by
   * `GLOW_UP_DEG` up and half gone at first or last light — the bloom of sunrise and sunset.
   */
  readonly glow: number;
  /**
   * How much the low sky is the morning's, 0 to 1 (`sunMorningOf`): dawn's colours at 1, dusk's at
   * 0, half each where the sun stands due north or south — so nothing flips at noon or midnight.
   */
  readonly morning: number;
}

/** Up: the low sky turns to the day's over the first 22°. */
const DAY_FROM_DEG = 22;
/** Down: the low sky turns to night over the first 12° under the one horizon. */
const NIGHT_FROM_DEG = 12;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * The two skies that stay: the full day's and deep night's. Each is one object, so through the
 * middle of a day, where the sky does not change, a play has nothing to draw again.
 */
const DAY_SKY: SceneSky = { to: 'day', share: 1, high: 1, glow: 0, morning: 0.5 };
const NIGHT_SKY: SceneSky = { to: 'night', share: 1, high: 1, glow: 0, morning: 0.5 };
/** The zenith reaches the day's blue by this height up, and the night's by first light down. */
const DAY_HIGH_FROM_DEG = 10;
const NIGHT_HIGH_FROM_DEG = -FIRST_LIGHT_DEG;
/** The sun-side bloom fades over this height up, and over twice first light's depth down. */
const GLOW_UP_DEG = 12;
const GLOW_DOWN_DEG = 12;
const HALF_TURN_DEG = 180;

/**
 * How much it is morning, 0 to 1, by the sun's bearing: 1 due east of the north–south line (before
 * its noon, in every hemisphere), 0 due west, half on the line itself — a smooth turn, never a flip.
 */
export const sunMorningOf = (azimuthDegrees: number) =>
  0.5 + 0.5 * Math.sin((azimuthDegrees * Math.PI) / HALF_TURN_DEG);

/** How far under the one horizon the sun is, as a share of `depthDeg` more: 0 at the horizon. */
const under = (elevationDegrees: number, depthDeg: number) =>
  clamp((SUN_HORIZON_DEG - elevationDegrees) / depthDeg);

export function sceneSkyOf(elevationDegrees: number, morning: number): SceneSky {
  if (sunIsUp(elevationDegrees)) {
    const share = clamp(elevationDegrees / DAY_FROM_DEG);
    const high = clamp(elevationDegrees / DAY_HIGH_FROM_DEG);
    const glow = 1 - clamp(elevationDegrees / GLOW_UP_DEG);
    return share === 1 ? DAY_SKY : { to: 'day', share, high, glow, morning };
  }
  // Measured from the one horizon, so nothing jumps as the sun crosses it.
  const share = under(elevationDegrees, NIGHT_FROM_DEG);
  const high = under(elevationDegrees, NIGHT_HIGH_FROM_DEG + SUN_HORIZON_DEG);
  const glow = 1 - under(elevationDegrees, GLOW_DOWN_DEG);
  return share === 1 ? NIGHT_SKY : { to: 'night', share, high, glow, morning };
}

/** The light: the sun's and the sky's, as shares of their full strength. */
export interface SceneLight {
  readonly sun: number;
  readonly sky: number;
  /** 0 white, 1 the warm light of sunrise and sunset. */
  readonly warmth: number;
  /**
   * How deep a shadow's shade is, as a share of its full depth: full with the sun well up, fading
   * to nothing as it comes down to the ground's own level — a sun on the horizon lights from the
   * side and lays no endless shadow, and the end of the day line has no jump.
   */
  readonly shade: number;
  /** The sun is up, by the one horizon (`sunIsUp`): the day's light, not the glow after sunset. */
  readonly up: boolean;
  /**
   * How bright a picture on the ground is drawn, as a share of as taken: as taken
   * with the sun well up, dimmer toward the horizon, dimmer still in the dusk to first or last
   * light, never under `GROUND_FLOOR` so every roof is still read.
   */
  readonly ground: number;
  /** How far the ground's light has gone to dusk's cool blue, 0 to 1: 0 with the sun up. */
  readonly cool: number;
}

/** Under this height the sun's light warms and weakens toward the horizon's. */
const WHITE_FROM_DEG = 25;
/** The sun's light at the horizon, and after it sets (a glow, no shadows): shares of full. */
const SUN_LOW = 0.46;
const SUN_SET = 0.14;
/** The sky's light keeps this share even at night: the scene is never black. */
const SKY_FLOOR = 0.73;
const SKY_SET = 0.8;
/** From this height up a shadow has its full shade; under it the shade fades to none at 0°. */
const SHADE_FULL_FROM_DEG = 8;
/** The ground picture as taken from this height up; at the horizon this share; at first light the floor. */
const GROUND_FULL_FROM_DEG = 15;
const GROUND_AT_HORIZON = 0.72;
const GROUND_FLOOR = 0.55;
/** First light's depth under the horizon (`FIRST_LIGHT_DEG`), as a positive number of degrees. */
const DUSK_DEPTH_DEG = -FIRST_LIGHT_DEG;

export function sceneLightOf(elevationDegrees: number): SceneLight {
  if (!sunIsUp(elevationDegrees)) {
    // From the one horizon down to first light, so nothing jumps as the sun crosses it.
    const deep = under(elevationDegrees, DUSK_DEPTH_DEG + SUN_HORIZON_DEG);
    const ground = GROUND_AT_HORIZON - (GROUND_AT_HORIZON - GROUND_FLOOR) * deep;
    return { sun: SUN_SET, sky: SKY_SET, warmth: 1, shade: 0, up: false, ground, cool: deep };
  }
  const high = clamp(elevationDegrees / WHITE_FROM_DEG);
  const shade = clamp(elevationDegrees / SHADE_FULL_FROM_DEG);
  const lit = clamp(elevationDegrees / GROUND_FULL_FROM_DEG);
  return {
    sun: SUN_LOW + (1 - SUN_LOW) * high,
    sky: SKY_FLOOR + (1 - SKY_FLOOR) * high,
    warmth: 1 - high,
    shade,
    up: true,
    ground: GROUND_AT_HORIZON + (1 - GROUND_AT_HORIZON) * lit,
    cool: 0,
  };
}

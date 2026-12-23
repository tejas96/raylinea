import {
  type SceneLight,
  type SceneSky,
  type SunBarView,
  type SunClock,
  type SunDay,
  type SunPosition,
  sceneLightOf,
  sceneSkyOf,
  sunMorningOf,
  towardSunOf,
} from '@raylinea/domain';

/** A unit step toward the sun in the scene (x east, y up, z south). */
export type TowardSun = readonly [number, number, number];

/**
 * The sun's scene as the 3D draws it (S2.2), in two parts so a play draws each as
 * often as it changes (B2). Every point is a step toward the sun, worked once here, so the disc,
 * the paths and the light agree.
 *
 * The day's part: the day picked as one solid path with a dot at its hours (B5), the other days as
 * faint ghosts a tap makes the day (R14, R15). It holds for every moment of the day.
 */
export interface SunSkyDay {
  readonly path: readonly TowardSun[];
  /** The path's highest sun: where the sun's view frames the path from; `null` with no path. */
  readonly noon: SunPosition | null;
  readonly ghosts: readonly { readonly day: SunDay; readonly path: readonly TowardSun[] }[];
  /** The whole hours the path marks, each a small dot on it. */
  readonly dots: readonly TowardSun[];
}

/** The moment's part: the sun with its time, and the sky. */
export interface SunSkyNow {
  /**
   * The sun's disc, warm when low (R13), and the time that rides on it; `null` where the sun stays
   * down, and in LiDAR.
   */
  readonly sun: {
    readonly toward: TowardSun;
    readonly elevationDegrees: number;
    readonly warmth: number;
    readonly at: SunClock;
  } | null;
  /** The sky by the true sun's height (R17); `null` in LiDAR, which stays dark. */
  readonly sky: SceneSky | null;
  /** Level on the horizon toward the true sun, up or down: where the sky's sunrise bloom stands. */
  readonly side: TowardSun | null;
}

/** The scene's light: where it comes from, and the domain's shares of it (S2.3). */
export interface SceneLightView extends SceneLight {
  readonly toward: TowardSun;
}

/** The light stands at least this high, so a set sun still lights the roofs from its side. */
const LIGHT_MIN_ELEVATION_DEG = 2;

/** The light of a sun, up or down: from where it stands, lifted just over the horizon. */
export function sceneLightViewOf(sun: SunPosition): SceneLightView {
  const lifted = {
    ...sun,
    elevationDegrees: Math.max(LIGHT_MIN_ELEVATION_DEG, sun.elevationDegrees),
  };
  return { toward: towardSunOf(lifted), ...sceneLightOf(sun.elevationDegrees) };
}

/**
 * Where the scene draws a sun: a step toward it, and a sun on the horizon — up by the one horizon,
 * its middle a little under the ground's level — on the ground's line, never under it.
 */
const drawnToward = (sun: SunPosition): TowardSun =>
  towardSunOf({ ...sun, elevationDegrees: Math.max(0, sun.elevationDegrees) });

const NO_DAY: SunSkyDay = { path: [], noon: null, ghosts: [], dots: [] };
const NO_SUN: SunSkyNow = { sun: null, sky: null, side: null };

/** The day's part for the strip's day; LiDAR stays dark (R11): its light alone, nothing drawn. */
export function sunSkyDayOf(
  day: Pick<SunBarView, 'path' | 'hours' | 'ghosts'>,
  dark: boolean,
  everyHours: number,
): SunSkyDay {
  if (dark) return NO_DAY;
  const noon = day.path.reduce<SunPosition | null>(
    (high, at) => (high === null || at.elevationDegrees > high.elevationDegrees ? at : high),
    null,
  );
  return {
    path: day.path.map(drawnToward),
    noon:
      noon === null
        ? null
        : { azimuthDegrees: noon.azimuthDegrees, elevationDegrees: noon.elevationDegrees },
    ghosts: day.ghosts.map((ghost) => ({ day: ghost.day, path: ghost.path.map(drawnToward) })),
    dots: day.hours.filter((hour) => hour.at.hour % everyHours === 0).map(drawnToward),
  };
}

/** The moment's part for the strip's view; nothing of it in LiDAR. */
export function sunSkyNowOf(
  view: Pick<SunBarView, 'sun' | 'trueSun' | 'line'>,
  dark: boolean,
): SunSkyNow {
  if (dark) return NO_SUN;
  const { sun, line } = view;
  return {
    sun:
      sun === null || line === null
        ? null
        : {
            toward: drawnToward(sun),
            elevationDegrees: sun.elevationDegrees,
            warmth: sceneLightOf(sun.elevationDegrees).warmth,
            at: line.at,
          },
    // Morning's sky or evening's, by the side of the sky the sun stands on.
    sky: sceneSkyOf(view.trueSun.elevationDegrees, sunMorningOf(view.trueSun.azimuthDegrees)),
    side: towardSunOf({ ...view.trueSun, elevationDegrees: 0 }),
  };
}

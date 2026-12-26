import type { Coordinate } from '../format/areas';
import { MONTHS_PER_YEAR } from '../format/month';
import type { GroundPoint } from './ground';
import { pointInside } from './roof-shape';
import { percentile, ringBox } from './site-grid';
import { type Eye, type Skyline, skylineAt, skylinesJoined, sunPassOf } from './site-skyline';
import { roofEyeAt, type SunBlockers } from './site-sun-blockers';
import type { RoofSunlight } from './site-sun-shown';
import { sunAt } from './sun';

/**
 * Sunlight: the share of the year's sun a spot of a roof keeps, 100 % where
 * nothing shades it. The clear-sky sun on the 21st of each month, every half hour, weighed by how
 * high it stands; the sky's own light counted too, cut by how much of the sky the spot sees. It is
 * shade, never energy — PVGIS is the one energy source — and it reads
 * the one shade model the sun chart reads, from the same eyes, so the two agree.
 */

export interface SunSample {
  readonly azimuthDeg: number;
  readonly elevationDeg: number;
  /** How much the sun at this height lights a level roof: the sine of its height. */
  readonly weight: number;
  /** Its month, January 0. */
  readonly month: number;
}

const SAMPLE_DAY = 21;
const HALF_HOUR_MS = 1_800_000;
const DAY_MS = 86_400_000;
const RADIANS = Math.PI / 180;

/** The year's sun at a place: the 21st of each month, every half hour it is up. */
export function yearSunSamples(place: Coordinate, year: number): SunSample[] {
  const samples: SunSample[] = [];
  for (let month = 0; month < MONTHS_PER_YEAR; month += 1) {
    const start = Date.UTC(year, month, SAMPLE_DAY);
    for (let at = start; at < start + DAY_MS; at += HALF_HOUR_MS) {
      const sun = sunAt(place, at);
      if (sun.elevationDegrees <= 0) continue;
      samples.push({
        azimuthDeg: sun.azimuthDegrees,
        elevationDeg: sun.elevationDegrees,
        weight: Math.sin(sun.elevationDegrees * RADIANS),
        month,
      });
    }
  }
  return samples;
}

/**
 * How much of the sky a spot sees, 0 to 1: the sky's light on a level roof under its skyline, the
 * mean of the squared cosine of the skyline's angle round the compass.
 */
export function skyViewOf(skyline: Skyline): number {
  if (skyline.elevationsDeg.length === 0) return 1;
  const sum = skyline.elevationsDeg.reduce((all, angle) => all + Math.cos(angle * RADIANS) ** 2, 0);
  return sum / skyline.elevationsDeg.length;
}

/**
 * The share of the year's sun a spot under `skyline` keeps, 0 to 1: the sun's disc where it stands
 * over the skyline, and the sky's light — `skyShare` of a level roof's — cut by how much sky it sees.
 */
export function sunShareOf(
  skyline: Skyline,
  samples: readonly SunSample[],
  skyShare: number,
): number {
  let all = 0;
  let kept = 0;
  for (const sample of samples) {
    all += sample.weight;
    // A blocked sample keeps what a see-through solid lets through: a quarter behind a 0.75 crown.
    kept += sample.weight * sunPassOf(skyline, sample.elevationDeg, sample.azimuthDeg);
  }
  const direct = all === 0 ? 1 : kept / all;
  return (1 - skyShare) * direct + skyShare * skyViewOf(skyline);
}

/** What an eye sees on the shade model: its skyline with the far hills laid under it. */
export function seenFrom(blockers: SunBlockers, eye: Eye): Skyline {
  return skylinesJoined(skylineAt(blockers, eye), blockers.far);
}

/**
 * The share each eye keeps on the shade model, in the order given — the Web Worker sends them back
 * as they come, so a big roof fills in while it is worked.
 */
export function sunSharesOf(
  blockers: SunBlockers,
  eyes: readonly Eye[],
  samples: readonly SunSample[],
): number[] {
  return eyes.map((eye) => sunShareOf(seenFrom(blockers, eye), samples, blockers.sky.share));
}

/** A roof's sunlight at a glance: its shadiest tenth, its middle and its sunniest tenth. */
export function sunlightSpread(shares: readonly number[]): {
  low: number;
  middle: number;
  high: number;
} | null {
  if (shares.length === 0) return null;
  return {
    low: percentile(shares, 0.1),
    middle: percentile(shares, 0.5),
    high: percentile(shares, 0.9),
  };
}

/** Sunlight is read on a roof every metre (board G24). */
const SUNLIGHT_CELL_M = 1;

/**
 * The share of the year's sun each metre of roof `roof` keeps, from an eye over the roof as drawn
 * at the metre's middle. A metre off the roof's deck, or that the map does not reach, is left out.
 */
export function roofSunlightOf(
  blockers: SunBlockers,
  roof: number,
  corners: readonly GroundPoint[],
  samples: readonly SunSample[],
): RoofSunlight {
  const box = ringBox(corners);
  const eyes: Eye[] = [];
  for (let east = box.west + SUNLIGHT_CELL_M / 2; east < box.east; east += SUNLIGHT_CELL_M) {
    for (let north = box.south + SUNLIGHT_CELL_M / 2; north < box.north; north += SUNLIGHT_CELL_M) {
      const at = { east, north };
      if (!pointInside(at, corners)) continue;
      const eye = roofEyeAt(blockers, roof, at);
      if (eye !== null) eyes.push(eye);
    }
  }
  const shares = sunSharesOf(blockers, eyes, samples);
  return {
    cellM: SUNLIGHT_CELL_M,
    cells: eyes.map((eye, i) => ({ east: eye.east, north: eye.north, share: shares[i] ?? 1 })),
  };
}

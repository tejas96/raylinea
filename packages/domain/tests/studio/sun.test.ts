import { describe, expect, it } from 'vitest';
import { sunAt, towardSunOf } from '../../src/studio/sun';

/**
 * Where the sun is (S2.1, R18): our sun against NOAA's solar calculator method
 * (Meeus), worked out here on its own as the oracle, at twelve places over four years — within
 * 0.02° in bearing and height wherever the sun is up.
 */
const RADIANS = Math.PI / 180;
const MS_PER_DAY = 86_400_000;
const wrap = (degrees: number, turn: number) => ((degrees % turn) + turn) % turn;

/** NOAA's method: the apparent sun, its declination and the equation of time, to about 0.01°. */
function noaaSunAt(latitude: number, longitude: number, atMs: number) {
  const julianDay = atMs / MS_PER_DAY + 2_440_587.5;
  const t = (julianDay - 2_451_545) / 36_525;
  const meanLongitude = wrap(280.46646 + t * (36_000.76983 + t * 0.0003032), 360);
  const anomaly = 357.52911 + t * (35_999.05029 - 0.0001537 * t);
  const eccentricity = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const m = anomaly * RADIANS;
  const centre =
    Math.sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * m) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * m) * 0.000289;
  const omega = (125.04 - 1934.136 * t) * RADIANS;
  const apparent = (meanLongitude + centre - 0.00569 - 0.00478 * Math.sin(omega)) * RADIANS;
  const meanObliquity =
    23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const obliquity = (meanObliquity + 0.00256 * Math.cos(omega)) * RADIANS;
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(apparent));
  const y = Math.tan(obliquity / 2) ** 2;
  const l0 = meanLongitude * RADIANS;
  const equationMinutes =
    (4 / RADIANS) *
    (y * Math.sin(2 * l0) -
      2 * eccentricity * Math.sin(m) +
      4 * eccentricity * y * Math.sin(m) * Math.cos(2 * l0) -
      0.5 * y * y * Math.sin(4 * l0) -
      1.25 * eccentricity * eccentricity * Math.sin(2 * m));
  const utcMinutes = (atMs % MS_PER_DAY) / 60_000;
  const solarMinutes = wrap(utcMinutes + equationMinutes + 4 * longitude, 1440);
  const hourAngle = (solarMinutes / 4 - 180) * RADIANS;
  const lat = latitude * RADIANS;
  const cosZenith =
    Math.sin(lat) * Math.sin(declination) +
    Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle);
  const elevation = 90 - Math.acos(Math.max(-1, Math.min(1, cosZenith))) / RADIANS;
  const azimuth = wrap(
    Math.atan2(
      Math.sin(hourAngle),
      Math.cos(hourAngle) * Math.sin(lat) - Math.tan(declination) * Math.cos(lat),
    ) /
      RADIANS +
      180,
    360,
  );
  return { azimuth, elevation };
}

/** Twelve places: the tropics, both hemispheres, both sides of the date line, the poles' edges. */
const PLACES = [
  ['Sangli', 16.85, 74.58],
  ['Munich', 48.14, 11.58],
  ['Tokyo', 35.68, 139.69],
  ['Austin', 30.27, -97.74],
  ['Jakarta', -6.2, 106.85],
  ['Dubai', 25.2, 55.27],
  ['Nairobi', -1.29, 36.82],
  ['Reykjavik', 64.15, -21.94],
  ['Sydney', -33.87, 151.21],
  ['Ushuaia', -54.8, -68.3],
  ['Null Island', 0, 0],
  ['Tromsø', 69.65, 18.96],
] as const;
const YEARS = [2024, 2026, 2030, 2045];
/** How far apart two suns stand on the sky, in degrees: bearing and height as one angle. */
const apartDeg = (
  a: { azimuthDegrees: number; elevationDegrees: number },
  b: { azimuth: number; elevation: number },
) => {
  const [ax, ay, az] = towardSunOf(a);
  const [bx, by, bz] = towardSunOf({ azimuthDegrees: b.azimuth, elevationDegrees: b.elevation });
  return Math.acos(Math.min(1, ax * bx + ay * by + az * bz)) / RADIANS;
};
const LIMIT_DEG = 0.02;

describe('the sun’s place against NOAA’s method (R18)', () => {
  it.each(PLACES)(
    '%s: within 0.02° on the sky, every moment the sun is up',
    (_, latitude, longitude) => {
      let worst = 0;
      for (const year of YEARS) {
        for (let day = 0; day < 365; day += 9) {
          for (let hour = 0; hour < 24; hour += 1) {
            const atMs = Date.UTC(year, 0, 1 + day, hour, 17);
            const ours = sunAt({ latitude, longitude }, atMs);
            const theirs = noaaSunAt(latitude, longitude, atMs);
            if (theirs.elevation <= 0) continue;
            worst = Math.max(worst, apartDeg(ours, theirs));
          }
        }
      }
      expect(worst).toBeLessThan(LIMIT_DEG);
    },
  );
});

describe('a step toward the sun in the scene (x east, y up, z south)', () => {
  it.each([
    ['a 10 m pole, sun 45° up in the south: a 10 m shadow to the north', 180, 45, 10, [0, 10]],
    ['the sun 45° up in the east: the shadow to the west', 90, 45, 10, [-10, 0]],
    ['the sun 30° up in the west: a 17.3 m shadow to the east', 270, 30, 10, [17.32, 0]],
    ['the sun overhead: no shadow', 0, 90, 10, [0, 0]],
  ] as const)('%s', (_, azimuthDegrees, elevationDegrees, poleM, [east, north]) => {
    const [x, y, z] = towardSunOf({ azimuthDegrees, elevationDegrees });
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 9);
    // The pole's top casts its shadow along the light, away from the sun, onto the ground.
    const reach = poleM / y;
    expect(-x * reach).toBeCloseTo(east, 2);
    expect(z * reach).toBeCloseTo(north, 2);
  });
});

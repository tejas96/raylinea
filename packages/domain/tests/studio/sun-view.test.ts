import { describe, expect, it } from 'vitest';
import { type SunViewAsk, sunViewOf } from '../../src/studio/sun-view';
import { VIEW_TILT_MAX } from '../../src/studio/view-moves';

/**
 * The sun's view (the audit's A7 and B6): the house is the subject — the camera
 * stands no farther than the roofs' own frame needs, the picture reaches the foot of the view,
 * and the day's path arches over the roofs in the sky, its noon inside the top of the view and
 * its ends out past the roofs.
 */

const HALF = Math.tan((15 * Math.PI) / 180);
/** A desktop's room (1536 × 864, bars 120 px) and an upright phone's (375 × 812, bars 200 px). */
const DESK = { across: HALF * (1536 / 864), along: HALF * (744 / 864) };
const PHONE = { across: HALF * (375 / 812), along: HALF * (612 / 812) };
const NOON_SOUTH = { azimuthDegrees: 180, elevationDegrees: 50 };

const ask = (over: Partial<SunViewAsk> = {}): SunViewAsk => ({
  middle: { east: 0, north: 0 },
  upM: 0,
  holdM: 60,
  noon: NOON_SOUTH,
  spread: DESK,
  clear: { west: -150, east: 150, south: -150, north: 150 },
  ...over,
});

/** Where the camera stands, and the unit step on the ground from it toward the point it looks at. */
function cameraOf(a: SunViewAsk) {
  const pose = sunViewOf(a);
  const back = { east: Math.sin(pose.turn), north: -Math.cos(pose.turn) };
  const camera = {
    east: pose.at.east + back.east * pose.distance * Math.sin(pose.tilt),
    north: pose.at.north + back.north * pose.distance * Math.sin(pose.tilt),
    up: pose.at.upM + pose.distance * Math.cos(pose.tilt),
  };
  return { pose, camera, ahead: { east: -back.east, north: -back.north } };
}

/** Where the ray at the foot of the room meets the ground, worked from the pose alone. */
function footOf(a: SunViewAsk) {
  const { pose, camera, ahead } = cameraOf(a);
  const below = Math.PI / 2 - pose.tilt + Math.atan(a.spread.along);
  const out = camera.up / Math.tan(below);
  return { east: camera.east + ahead.east * out, north: camera.north + ahead.north * out };
}

/** How far ahead of the camera, along its line of sight, a point of the scene lies. */
function depthOf(a: SunViewAsk, point: { east: number; north: number; up: number }) {
  const { pose, camera, ahead } = cameraOf(a);
  const along =
    (point.east - camera.east) * ahead.east + (point.north - camera.north) * ahead.north;
  return along * Math.sin(pose.tilt) - (point.up - camera.up) * Math.cos(pose.tilt);
}

/** The noon sun's angle over the line of sight, as a share of the room's upper half. */
function noonInRoom(a: SunViewAsk) {
  const { pose, camera, ahead } = cameraOf(a);
  const elevation = (a.noon.elevationDegrees * Math.PI) / 180;
  const sun = {
    east: a.middle.east + ahead.east * pose.radiusM * Math.cos(elevation),
    north: a.middle.north + ahead.north * pose.radiusM * Math.cos(elevation),
    up: pose.radiusM * Math.sin(elevation),
  };
  const across = (sun.east - camera.east) * ahead.east + (sun.north - camera.north) * ahead.north;
  const over = Math.atan2(sun.up - camera.up, across) + (Math.PI / 2 - pose.tilt);
  return over / Math.atan(a.spread.along);
}

const inside = (p: { east: number; north: number }, box: NonNullable<SunViewAsk['clear']>) =>
  p.east >= box.west && p.east <= box.east && p.north >= box.south && p.north <= box.north;

describe('sunViewOf — the house first', () => {
  it.each([
    ['a desktop', DESK],
    ['an upright phone', PHONE],
  ])('on %s stands as far from the roofs as their frame needs, never farther', (_, spread) => {
    const a = ask({ spread });
    const frame = a.holdM / Math.min(spread.across, spread.along);
    expect(depthOf(a, { ...a.middle, up: 0 })).toBeCloseTo(frame, 6);
  });

  it.each([
    ['the south', 180],
    ['the north', 0],
    ['the east', 90],
    ['the south-west', 225],
  ])('stands away from a noon sun in %s, looking toward it', (_, azimuthDegrees) => {
    const a = ask({ noon: { azimuthDegrees, elevationDegrees: 60 } });
    const { camera } = cameraOf(a);
    const toSun = {
      east: Math.sin((azimuthDegrees * Math.PI) / 180),
      north: Math.cos((azimuthDegrees * Math.PI) / 180),
    };
    const out = Math.hypot(camera.east, camera.north);
    expect((camera.east * toSun.east + camera.north * toSun.north) / out).toBeCloseTo(-1, 6);
  });
});

describe('sunViewOf — the picture reaches the foot of the view', () => {
  it.each([
    ['a desktop, a wide picture', DESK, 150],
    ['a desktop, a tight picture', DESK, 90],
    ['a phone, a wide picture', PHONE, 150],
    ['a phone, a tight picture', PHONE, 90],
  ])('on %s the ground at the foot is on the picture', (_, spread, half) => {
    const clear = { west: -half, east: half, south: -half, north: half };
    const a = ask({ spread, clear });
    expect(inside(footOf(a), clear)).toBe(true);
    // The roofs stay whole in the frame: no nearer than their frame needs.
    expect(depthOf(a, { ...a.middle, up: 0 })).toBeCloseTo(
      a.holdM / Math.min(spread.across, spread.along),
      6,
    );
  });

  /** How far the roofs' middle sits under the room's middle, as a share of the way to its foot. */
  const dropOf = (a: SunViewAsk) => {
    const { pose } = cameraOf(a);
    const under = Math.atan2(
      Math.hypot(pose.at.east - a.middle.east, pose.at.north - a.middle.north) *
        Math.cos(pose.tilt),
      depthOf(a, { ...a.middle, up: 0 }),
    );
    return Math.tan(under) / a.spread.along;
  };

  it.each([
    ['a desktop, a wide picture', DESK, 2_000],
    ['a desktop, a tight picture', DESK, 90],
    ['a phone, a wide picture', PHONE, 2_000],
    ['a phone, a tight picture', PHONE, 90],
  ])('on %s never tilts past the one limit every 3D view keeps (A9)', (_, spread, half) => {
    const clear = { west: -half, east: half, south: -half, north: half };
    expect(sunViewOf(ask({ spread, clear })).tilt).toBeLessThanOrEqual(VIEW_TILT_MAX);
  });

  it.each([
    ['a desktop, a wide picture: the sky over the roofs', DESK, 2_000, 70, 70],
    ['a desktop, a tight picture: slid, the sky kept', DESK, 90, 70, 70],
    ['a phone, a wide picture: the sky over the roofs', PHONE, 2_000, 70, 70],
    ['a phone, a tight picture: tilted down, never below the 3D view', PHONE, 90, 46, 69],
  ])('on %s', (_, spread, half, low, high) => {
    const clear = { west: -half, east: half, south: -half, north: half };
    const a = ask({ spread, clear });
    const degrees = (sunViewOf(a).tilt * 180) / Math.PI;
    expect(degrees).toBeGreaterThanOrEqual(low - 1e-9);
    expect(degrees).toBeLessThanOrEqual(high + 1e-9);
  });

  it.each([
    ['a desktop', DESK, 90],
    ['a phone', PHONE, 150],
    ['a phone, a tight picture', PHONE, 90],
  ])(
    'on %s keeps the roofs’ middle in the upper half of the way to the foot',
    (_, spread, half) => {
      const clear = { west: -half, east: half, south: -half, north: half };
      expect(dropOf(ask({ spread, clear }))).toBeLessThanOrEqual(0.5 + 1e-9);
    },
  );

  it('looks at the roofs’ middle where the foot already lies on the picture', () => {
    const clear = { west: -2_000, east: 2_000, south: -2_000, north: 2_000 };
    const { pose } = cameraOf(ask({ clear }));
    expect(pose.at.east).toBeCloseTo(0, 6);
    expect(pose.at.north).toBeCloseTo(0, 6);
  });

  it('looks at the roofs’ middle with no picture to keep the foot on', () => {
    const { pose } = cameraOf(ask({ clear: null }));
    expect(pose.at.east).toBeCloseTo(0, 6);
    expect(pose.at.north).toBeCloseTo(0, 6);
  });
});

describe('sunViewOf — the path arches over the roofs in the sky', () => {
  it.each([
    ['a desktop, winter', DESK, 50],
    ['a desktop, a far-north winter', DESK, 8],
    ['a phone, summer', PHONE, 75],
    ['a phone, winter', PHONE, 50],
    ['a phone, a far-north winter', PHONE, 8],
  ])('on %s its noon sits inside the top of the view', (_, spread, elevationDegrees) => {
    const a = ask({ spread, noon: { azimuthDegrees: 180, elevationDegrees } });
    const share = noonInRoom(a);
    expect(share).toBeGreaterThan(0.6);
    expect(share).toBeLessThanOrEqual(1);
  });

  it.each([
    ['a desktop, summer', DESK, 75],
    ['a desktop, overhead', DESK, 88],
  ])(
    'on %s, where its noon would need a path in on the roofs, keeps its ends out past them and lets its top go over the view',
    (_, spread, elevationDegrees) => {
      const a = ask({ spread, noon: { azimuthDegrees: 180, elevationDegrees } });
      expect(sunViewOf(a).radiusM).toBe(a.holdM);
      expect(noonInRoom(a)).toBeGreaterThan(1);
    },
  );

  it.each([
    ['a desktop', DESK],
    ['a phone', PHONE],
  ])('on %s its ends come down out past the roofs, never on them', (_, spread) => {
    const { pose } = cameraOf(ask({ spread }));
    expect(pose.radiusM).toBeGreaterThanOrEqual(60);
  });

  it('draws the path far out, in the sky, on a day the sun stays down at noon (a polar night)', () => {
    const { pose } = cameraOf(ask({ noon: { azimuthDegrees: 180, elevationDegrees: -10 } }));
    expect(pose.radiusM).toBeCloseTo(pose.distance * 3, 6);
  });
});

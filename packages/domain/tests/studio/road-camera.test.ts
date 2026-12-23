import { describe, expect, it } from 'vitest';
import { EMPTY_STUDIO_DOCUMENT } from '../../src/studio/document';
import {
  ROAD_LINE_UP_MAX_M,
  type RoadCamera,
  roadAcrossDeg,
  roadCameraOf,
  roadGroundOf,
  roadHeadingTo,
  roadLinedUp,
  roadLineUpCleared,
  roadLineUpDragged,
  roadLineUpMovedM,
  roadLineUpNudged,
  roadLineUpOf,
  roadPitchTo,
  roadScreenOf,
} from '../../src/studio/road-camera';

/**
 * The numbers of a real street photo (Sita Niwas, Sangli): where the map provider's viewer said the
 * photo stands and looks, and where a 3D engine drew the roof's four corners on it, at a desktop
 * and at a phone. The camera's sums must land on the same pixels.
 */
const PHOTO = { east: 9.303797796510827, north: 27.483975091512463 };
const STREET_M = 0.8;
const ROOF_UP = 10.25;
const ROOF = [
  { east: -5.66, north: 19.38, up: ROOF_UP },
  { east: 11.78, north: 15.83, up: ROOF_UP },
  { east: 7.71, north: -4.17, up: ROOF_UP },
  { east: -9.73, north: -0.63, up: ROOF_UP },
] as const;
const LINED = { east: 0, north: 1, lift: 0 };
const OFF = { east: -1, north: -2, lift: 0 };
const DESK = { width: 1280, height: 800, zoom: 1.0000000000000002, pitchDeg: 12 };
const PHONE = { width: 390, height: 800, zoom: 2.036525876025114, pitchDeg: 18 };
const cameraOf = (
  box: typeof DESK,
  lineUp: { east: number; north: number; lift: number },
): RoadCamera => roadCameraOf({ photo: PHOTO, streetM: STREET_M, headingDeg: 201, lineUp, ...box });

const DRAWN_LINED_DESK = [
  { x: 1194.8379736834702, y: 190.95153014858667 },
  { x: 259.34155779954466, y: 94.79994127905611 },
  { x: 437.362117868346, y: 384.43822356816946 },
  { x: 796.7600348266078, y: 397.72136130122914 },
] as const;
const DRAWN_LINED_PHONE = [
  { x: 532.1104988496861, y: 314.32762408202507 },
  { x: -32.804105194849086, y: 258.3894058074244 },
  { x: 67.97832881962435, y: 432.2332074119843 },
  { x: 293.4778441553298, y: 440.6023511024477 },
] as const;
const DRAWN_OFF_DESK = [
  { x: 1083.8773487073306, y: 256.50120009615034 },
  { x: 340.386938617715, y: 196.5801608577407 },
  { x: 453.5498106729514, y: 398.59661420093397 },
  { x: 780.773859679037, y: 409.6045558783053 },
] as const;

/** Every corner within `px` pixels of where the engine drew it. */
function within(camera: RoadCamera, drawn: readonly { x: number; y: number }[], px: number) {
  ROOF.forEach((corner, i) => {
    const seen = roadScreenOf(camera, corner);
    const was = drawn[i] as { x: number; y: number };
    expect(seen, `corner ${i}`).not.toBeNull();
    expect(Math.abs((seen?.x ?? 0) - was.x), `corner ${i} across`).toBeLessThan(px);
    expect(Math.abs((seen?.y ?? 0) - was.y), `corner ${i} down`).toBeLessThan(px);
  });
}

describe('the angle of view at a zoom', () => {
  it('is 90° at zoom 1 and 52° where a phone opens, near zoom 2', () => {
    expect(roadAcrossDeg(1)).toBeCloseTo(90, 6);
    expect(roadAcrossDeg(PHONE.zoom)).toBeCloseTo(51.978467167666025, 6);
  });

  it('is not 180 / 2^zoom: that rule is over 7° out on a phone', () => {
    const other = 180 / 2 ** PHONE.zoom;
    expect(Math.abs(roadAcrossDeg(PHONE.zoom) - other)).toBeGreaterThan(7);
  });
});

describe('the design lands on the photo where a 3D engine drew it', () => {
  it('on a desktop, lined up', () => {
    within(cameraOf(DESK, LINED), DRAWN_LINED_DESK, 2);
  });

  it('on a phone, at the zoom the viewer picks there', () => {
    within(cameraOf(PHONE, LINED), DRAWN_LINED_PHONE, 2);
  });

  it('before it is lined up, 3 m off', () => {
    within(cameraOf(DESK, OFF), DRAWN_OFF_DESK, 2);
  });

  it('gives a point behind the lens no place', () => {
    expect(roadScreenOf(cameraOf(DESK, LINED), { east: 9.3, north: 60, up: 3 })).toBeNull();
  });
});

describe('a spot of the photo, back on the ground', () => {
  it('is the roof corner it shows, at the roof’s height', () => {
    const camera = cameraOf(DESK, LINED);
    ROOF.forEach((corner, i) => {
      const back = roadGroundOf(camera, DRAWN_LINED_DESK[i] as { x: number; y: number }, ROOF_UP);
      expect(back?.east).toBeCloseTo(corner.east, 1);
      expect(back?.north).toBeCloseTo(corner.north, 1);
    });
  });

  it('is nowhere when the spot looks down and the level is above the lens', () => {
    expect(roadGroundOf(cameraOf(DESK, LINED), { x: 640, y: 790 }, ROOF_UP)).toBeNull();
  });
});

describe('line up: one drag of the roof’s edge', () => {
  it('gives the whole move on the ground — across the photo and toward it', () => {
    const lined = roadLineUpDragged(OFF, cameraOf(DESK, OFF), ROOF[0], DRAWN_LINED_DESK[0]);
    expect(lined).toEqual(LINED);
  });

  it('holds from another corner of the roof too', () => {
    const lined = roadLineUpDragged(OFF, cameraOf(DESK, OFF), ROOF[3], DRAWN_LINED_DESK[3]);
    expect(lined).toEqual(LINED);
  });

  it('keeps the lift', () => {
    const lifted = { ...OFF, lift: 0.4 };
    const camera = cameraOf(DESK, lifted);
    const now = roadScreenOf(camera, ROOF[3]);
    const to = { x: (now?.x ?? 0) + 40, y: now?.y ?? 0 };
    const dragged = roadLineUpDragged(lifted, camera, ROOF[3], to);
    expect(dragged.lift).toBe(0.4);
    expect(dragged.east).not.toBe(lifted.east);
  });

  it('changes nothing when the spot never meets the roof’s level', () => {
    const same = roadLineUpDragged(OFF, cameraOf(DESK, OFF), ROOF[0], { x: 640, y: 799 });
    expect(same).toBe(OFF);
  });
});

describe('line up: never farther than a street photo is ever off', () => {
  it('a drag to just over the horizon, where the roof’s level is met far away, stops at the reach', () => {
    const camera = cameraOf(DESK, OFF);
    const level = roadScreenOf(camera, {
      east: camera.east + 2_000,
      north: camera.north - 5_000,
      up: ROOF_UP,
    });
    expect(level).not.toBeNull();
    const far = roadLineUpDragged(OFF, camera, ROOF[0], level ?? { x: 0, y: 0 });
    expect(Math.hypot(far.east, far.north)).toBeCloseTo(ROAD_LINE_UP_MAX_M, 0);
    expect(far.lift).toBe(OFF.lift);
  });

  it.each([
    ['at the reach: kept', ROAD_LINE_UP_MAX_M - 0.1, 1, ROAD_LINE_UP_MAX_M],
    ['a step past it: stays at the reach', ROAD_LINE_UP_MAX_M, 1, ROAD_LINE_UP_MAX_M],
    ['back inside: moves', ROAD_LINE_UP_MAX_M, -1, ROAD_LINE_UP_MAX_M - 0.1],
  ])('the arrows, %s', (_, east, right, after) => {
    // Looking north, right on the photo is east.
    const moved = roadLineUpNudged({ east, north: 0, lift: 0 }, 0, { right, up: 0 });
    expect(moved.east).toBeCloseTo(after, 6);
  });
});

describe('line up: the arrows', () => {
  it('move the design across the photo, 10 cm a step', () => {
    // Looking north, right on the photo is east.
    expect(roadLineUpNudged(LINED, 0, { right: 1, up: 0 })).toEqual({
      east: 0.1,
      north: 1,
      lift: 0,
    });
    // Looking east, right on the photo is south: ten steps are a metre.
    expect(roadLineUpNudged(LINED, 90, { right: 1, up: 0 }, 10)).toEqual({
      east: 0,
      north: 0,
      lift: 0,
    });
  });

  it('lift it, within the lift’s own limit', () => {
    expect(roadLineUpNudged(LINED, 201, { right: 0, up: 1 }).lift).toBe(0.1);
    expect(roadLineUpNudged({ ...LINED, lift: 3 }, 201, { right: 0, up: 1 }).lift).toBe(3);
    expect(roadLineUpNudged({ ...LINED, lift: -3 }, 201, { right: 0, up: -1 }).lift).toBe(-3);
  });
});

describe('the line-up in force, and how far it is', () => {
  it('is none until a person lines the house up', () => {
    expect(roadLineUpOf(undefined)).toEqual({ east: 0, north: 0, lift: 0 });
    expect(roadLineUpOf({ roadLineUp: LINED })).toBe(LINED);
  });

  it('is one figure for the sheet', () => {
    expect(roadLineUpMovedM({ east: 3, north: 4, lift: 0 })).toBe(5);
  });
});

describe('the heading from a photo to the house', () => {
  it('is clockwise from north', () => {
    expect(roadHeadingTo({ east: 0, north: 0 }, { east: 0, north: 5 })).toBeCloseTo(0, 6);
    expect(roadHeadingTo({ east: 0, north: 0 }, { east: 5, north: 0 })).toBeCloseTo(90, 6);
    expect(roadHeadingTo({ east: 0, north: 0 }, { east: -5, north: 0 })).toBeCloseTo(270, 6);
  });
});

describe('the pitch a photo first looks at', () => {
  it.each([
    // the edge over the lens, how far → the pitch
    ['a tall roof near: the edge is 45° up, shown 14° over the middle', 8, 8, 31],
    ['a low roof far off: seen level', 2, 40, 0],
    ['a roof under the lens: never looked down at', -2, 10, 0],
    ['a tower beside the lens: no steeper than 50°', 40, 2, 50],
    ['a photo on the roof’s own edge: straight up, so no steeper than 50°', 8, 0, 50],
  ])('%s', (_, upM, farM, pitch) => {
    expect(roadPitchTo(upM, farM)).toBeCloseTo(pitch, 6);
  });
});

describe('the line-up kept with the design', () => {
  const lifted = { dataStamp: { source: 'google_solar', quality: 'base', dataOn: null } } as const;
  const design = { ...EMPTY_STUDIO_DOCUMENT, site: lifted };

  it('is written beside what the design keeps of its site, which stays', () => {
    const lined = roadLinedUp(design, LINED);
    expect(lined.site).toEqual({ ...lifted, roadLineUp: LINED });
  });

  it('is the same design when nothing moved', () => {
    const lined = roadLinedUp(design, LINED);
    expect(roadLinedUp(lined, { ...LINED })).toBe(lined);
  });

  it('is none when it is a line-up of nothing: the key goes', () => {
    const lined = roadLinedUp(design, LINED);
    const back = roadLinedUp(lined, { east: 0, north: 0, lift: 0 });
    expect(back.site).toEqual(lifted);
    expect(roadLinedUp(design, { east: 0, north: 0, lift: 0 })).toBe(design);
  });

  it('goes on Back to automatic, and the rest stays', () => {
    const lined = roadLinedUp(design, LINED);
    expect(roadLineUpCleared(lined).site).toEqual(lifted);
    expect(roadLineUpCleared(design)).toBe(design);
  });
});

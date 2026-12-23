import { describe, expect, it } from 'vitest';
import { EMPTY_STUDIO_DOCUMENT, type StudioDocument } from '../../src/studio/document';
import {
  COMPARE_DRAWN,
  heightKeyOf,
  LIDAR_LOOKS,
  LIDAR_START,
  type LidarEvent,
  type LidarView,
  lidarHoldsFoot,
  lidarHoldsStrip,
  lidarViewAfter,
  linedUp,
  lineUpCleared,
  lineUpDragged,
  lineUpLifted,
  lineUpNudged,
  lineUpOf,
} from '../../src/studio/site-view';

/**
 * The height view's line-up and key: 10 cm steps, ±3 m up and
 * down, ±5 m each way, arrows that follow the screen; Back to automatic; the key's two ends.
 */

const design: StudioDocument = { ...EMPTY_STUDIO_DOCUMENT, roofs: [] };

describe('lining the map up by hand', () => {
  it.each([
    ['a lift kept to 10 cm', 0.34, 0.3],
    ['3 m is the most', 3.4, 3],
    ['−3 m the least', -9, -3],
  ])('%s', (_, lift, kept) => {
    expect(lineUpOf(lineUpLifted(design, lift)).lift).toBeCloseTo(kept, 9);
  });

  it('an arrow moves the map 10 cm the way it points on the screen, whatever the camera’s turn', () => {
    const east = lineUpNudged(design, { east: 3, north: 0 });
    expect(lineUpOf(east)).toEqual({ east: 0.1, north: 0, lift: 0 });
    const turned = lineUpNudged(east, { east: 0, north: -1 });
    expect(lineUpOf(turned).north).toBeCloseTo(-0.1, 9);
  });

  it('the map moves as far as the arrows take it: no limit', () => {
    let moved = design;
    for (let i = 0; i < 60; i += 1) moved = lineUpNudged(moved, { east: 1, north: 0 });
    expect(lineUpOf(moved).east).toBeCloseTo(6, 9);
  });

  it('back to automatic, or a line-up back at zero, leaves no line-up stored', () => {
    expect(lineUpCleared(lineUpLifted(design, 1)).site?.lineUp).toBeUndefined();
    expect(lineUpLifted(lineUpLifted(design, 1), 0).site?.lineUp).toBeUndefined();
  });
});

describe('the height view’s key', () => {
  it('runs from the low to the high of the map near the roofs, a pit and a mast left out', () => {
    const heights = [...Array.from({ length: 98 }, (_, i) => (i % 10) * 0.7), -4, 40];
    expect(heightKeyOf(heights)).toEqual({ lowM: 0, highM: 7 });
  });

  it('no height: no key', () => {
    expect(heightKeyOf([Number.NaN])).toBeNull();
  });
});

describe('a point of the map, where the line-up moved it', () => {
  it.each([
    ['no line-up leaves it', { east: 0, north: 0, lift: 0 }, { east: 5, north: 2 }],
    ['east and north move it so', { east: 0.3, north: -0.2, lift: 1 }, { east: 5.3, north: 1.8 }],
  ])('%s', (_, lineUp, moved) => {
    const point = linedUp({ east: 5, north: 2 }, lineUp);
    expect(point.east).toBeCloseTo(moved.east, 9);
    expect(point.north).toBeCloseTo(moved.north, 9);
  });
});

describe('the studio lines the map up by itself; the person moves on from there (step 1)', () => {
  const automatic = { east: 0.75, north: -0.5, lift: 0 };

  it('with no line-up of the person’s, the automatic one is in force', () => {
    expect(lineUpOf(design, automatic)).toEqual(automatic);
    expect(lineUpOf(design, null)).toEqual({ east: 0, north: 0, lift: 0 });
  });

  it('an arrow starts from the automatic place, and back there stores nothing', () => {
    const nudged = lineUpNudged(design, { east: 1, north: 0 }, automatic);
    expect(lineUpOf(nudged, automatic).east).toBeCloseTo(0.9, 9);
    const back = lineUpNudged(nudged, { east: -1, north: 0 }, automatic);
    expect(lineUpOf(back, automatic).east).toBeCloseTo(0.8, 9);
    expect(lineUpCleared(back).site?.lineUp).toBeUndefined();
  });

  it('a person’s line-up wins over the automatic one, back at zero included', () => {
    const zero = lineUpDragged(design, { east: 0, north: 0 }, automatic);
    expect(zero.site?.lineUp).toEqual({ east: 0, north: 0, lift: 0 });
    expect(lineUpOf(zero, automatic)).toEqual({ east: 0, north: 0, lift: 0 });
  });

  it('a drag that ends where the map lies changes nothing: no Undo step', () => {
    const moved = lineUpDragged(design, { east: 1, north: 1 });
    expect(lineUpDragged(moved, { east: 1.02, north: 0.98 })).toBe(moved);
    expect(lineUpDragged(design, { east: 0, north: 0 })).toBe(design);
  });

  it.each([
    ['a drag kept to 10 cm', { east: 1.234, north: -2.06 }, { east: 1.2, north: -2.1 }],
    ['and as far as it is dragged, any way', { east: 27.04, north: -90 }, { east: 27, north: -90 }],
  ])('%s', (_, to, kept) => {
    const moved = lineUpOf(lineUpDragged(design, to));
    expect(moved.east).toBeCloseTo(kept.east, 9);
    expect(moved.north).toBeCloseTo(kept.north, 9);
  });
});

describe('LiDAR’s view (the LiDAR board: three looks, Compare, two rows)', () => {
  const on: LidarView = { ...LIDAR_START, on: true };
  const phone: LidarView = { ...on, rowsAtFoot: true };
  const rowsOpen: LidarView = { ...phone, rows: true };
  const played = (view: LidarView, ...events: LidarEvent[]) => events.reduce(lidarViewAfter, view);

  it('LiDAR opens on the Photo look, the drawn roofs whole (Compare at 100)', () => {
    expect(LIDAR_START.look).toBe('photo');
    expect(LIDAR_START.compare).toBe(COMPARE_DRAWN);
  });

  it('three looks: Photo, Heights, Sunlight (Sunlight is a look, not a switch beside it)', () => {
    expect(LIDAR_LOOKS).toEqual(['photo', 'heights', 'sunlight']);
  });

  it.each<[string, LidarView, LidarEvent[], Partial<LidarView>]>([
    [
      'the button turns it on, Photo first; a wide screen has no rows to open',
      LIDAR_START,
      [{ kind: 'toggle', rowsAtFoot: false }],
      { on: true, look: 'photo', rows: false, rowsAtFoot: false },
    ],
    [
      'on a phone the rows start closed, so the building has the whole screen',
      LIDAR_START,
      [{ kind: 'toggle', rowsAtFoot: true }],
      { on: true, rows: false, rowsAtFoot: true },
    ],
    [
      'the button again turns it off and closes the rows',
      rowsOpen,
      [{ kind: 'toggle', rowsAtFoot: true }],
      { on: false, rows: false },
    ],
    ['× or the top view turns it off', rowsOpen, [{ kind: 'off' }], { on: false, rows: false }],
    [
      'LiDAR off: Compare goes back to the drawn roofs, so it always opens there (L22)',
      { ...on, compare: 0.35 },
      [{ kind: 'off' }],
      { on: false, compare: COMPARE_DRAWN },
    ],
    [
      'and so does the button that turns it off',
      { ...on, compare: 0 },
      [{ kind: 'toggle', rowsAtFoot: false }],
      { on: false, compare: COMPARE_DRAWN },
    ],
    ['phone: Esc closes the rows first', rowsOpen, [{ kind: 'back' }], { rows: false }],
    [
      'then Esc turns LiDAR off',
      rowsOpen,
      [{ kind: 'back' }, { kind: 'back' }],
      { on: false, rows: false },
    ],
    [
      'wide: Esc turns LiDAR off at once: no rows to close (L23)',
      on,
      [{ kind: 'back' }],
      { on: false },
    ],
    ['phone: the rows open', phone, [{ kind: 'rows', open: true }], { rows: true }],
    ['phone: the rows close', rowsOpen, [{ kind: 'rows', open: false }], { rows: false }],
    ['wide: the rows never fold, so nothing opens (L23)', on, [{ kind: 'rows', open: true }], {}],
    [
      'the rows wait while LiDAR is off',
      { ...LIDAR_START, rowsAtFoot: true },
      [{ kind: 'rows', open: true }],
      {},
    ],
    ['Heights is one tap away', on, [{ kind: 'look', look: 'heights' }], { look: 'heights' }],
    ['so is Sunlight', on, [{ kind: 'look', look: 'sunlight' }], { look: 'sunlight' }],
    ['Compare is kept to its ends', on, [{ kind: 'compare', share: 1.4 }], { compare: 1 }],
    ['and to its low end', on, [{ kind: 'compare', share: -0.2 }], { compare: 0 }],
    ['Compare at 35', on, [{ kind: 'compare', share: 0.35 }], { compare: 0.35 }],
    [
      'Compare is kept to its 5 % steps: the grip’s drag lands where the row’s slider would',
      on,
      [{ kind: 'compare', share: 0.371 }],
      { compare: 0.35 },
    ],
    [
      'a drag to the very edge lands on the end: the line goes',
      on,
      [{ kind: 'compare', share: 0.98 }],
      { compare: 1 },
    ],
    ['the first press puts the hint away', on, [{ kind: 'pressed' }], { tipGone: true }],
    [
      'phone: a tap on a roof closes the rows; the sheet takes the foot',
      rowsOpen,
      [{ kind: 'roof_tapped' }],
      { rows: false },
    ],
    ['wide: a tap on a roof changes nothing', on, [{ kind: 'roof_tapped' }], {}],
    [
      'the screen narrows to a phone: the rows wait at the foot, closed',
      on,
      [{ kind: 'rows_place', atFoot: true }],
      { rowsAtFoot: true, rows: false },
    ],
    [
      'the screen widens: the rows stand at the top’s end, never folded',
      rowsOpen,
      [{ kind: 'rows_place', atFoot: false }],
      { rowsAtFoot: false, rows: false },
    ],
  ])('%s', (_, from, events, changed) => {
    expect(played(from, ...events)).toEqual({ ...from, ...changed });
  });

  it('an event that changes nothing gives the same view', () => {
    expect(lidarViewAfter(on, { kind: 'look', look: 'photo' })).toBe(on);
    expect(lidarViewAfter(on, { kind: 'rows', open: false })).toBe(on);
    expect(lidarViewAfter(on, { kind: 'compare', share: 1 })).toBe(on);
    expect(lidarViewAfter(on, { kind: 'rows_place', atFoot: false })).toBe(on);
    expect(lidarViewAfter(LIDAR_START, { kind: 'back' })).toBe(LIDAR_START);
    expect(lidarViewAfter(LIDAR_START, { kind: 'off' })).toBe(LIDAR_START);
    expect(lidarViewAfter(LIDAR_START, { kind: 'why', shown: false })).toBe(LIDAR_START);
    expect(lidarViewAfter(LIDAR_START, { kind: 'why', shown: true }).why).toBe(true);
  });
});

/** Something of LiDAR's holds a phone's foot alone (L25, L28): Zoom steps aside for it. */
describe('LiDAR holds a phone’s foot', () => {
  it.each([
    ['LiDAR off', { on: false, rowsAtFoot: true, rows: true }, true, false],
    ['a phone, its rows open', { on: true, rowsAtFoot: true, rows: true }, false, true],
    ['a phone, the scan on its way, failed or offline', { on: true, rowsAtFoot: true }, true, true],
    ['a phone, nothing of LiDAR’s at the foot', { on: true, rowsAtFoot: true }, false, false],
    [
      'a wide screen: its rows stand at the top’s end',
      { on: true, rowsAtFoot: false },
      true,
      false,
    ],
  ])('%s', (_, view, scanWaits, holds) => {
    expect(lidarHoldsFoot({ ...LIDAR_START, ...view }, scanWaits)).toBe(holds);
  });
});

/** The time strip in LiDAR (board frames 13 and 15): always open on a wide screen, the Sun tool's on a phone. */
describe('LiDAR and the time strip', () => {
  it.each([
    ['LiDAR off', { on: false, rowsAtFoot: false }, false],
    ['on, a wide screen: it holds the strip open', { on: true, rowsAtFoot: false }, true],
    ['on, a phone: the Sun tool opens it', { on: true, rowsAtFoot: true }, false],
  ])('%s', (_, view, holds) => {
    expect(lidarHoldsStrip({ ...LIDAR_START, ...view })).toBe(holds);
  });
});

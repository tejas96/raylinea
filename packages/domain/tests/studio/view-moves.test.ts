import { describe, expect, it } from 'vitest';
import {
  twoFingerReading,
  twoFingerTilt,
  viewAfterSun,
  viewMeeting,
  wheelReading,
  wheelZoomFactor,
  zoomAbout,
  zoomEndsOf,
} from '../../src/studio/view-moves';

/**
 * The studio camera's own moves (the audit's A4–A6): a wheel always zooms, by a
 * gentle step whatever the device sends; a zoom keeps the ground under the pointer where it is;
 * closing the sun gives the person their own view back.
 */

describe('wheelReading — a wheel zooms, whatever the mouse or the screen scale', () => {
  it('reads a whole mouse click as a zoom', () => {
    expect(wheelReading({ deltaX: 0, deltaY: 100 })).toBe('zoom');
    expect(wheelReading({ deltaX: 0, deltaY: -120 })).toBe('zoom');
  });

  it('reads a click the page zoom or the display scale made a fraction as a zoom', () => {
    // 100 at 150 % display scale, 100 at 110 % page zoom, a Mac line at 110 %.
    expect(wheelReading({ deltaX: 0, deltaY: 66.666_7 })).toBe('zoom');
    expect(wheelReading({ deltaX: 0, deltaY: 90.909 })).toBe('zoom');
    expect(wheelReading({ deltaX: 0, deltaY: -3.636_6 })).toBe('zoom');
    // The step the audit's tool sent, which slid the map sideways.
    expect(wheelReading({ deltaX: 0, deltaY: -496.551_696_777_343_75 })).toBe('zoom');
  });

  it('reads a smooth wheel and a two-finger swipe up or down as a zoom', () => {
    expect(wheelReading({ deltaX: 0, deltaY: 1.25 })).toBe('zoom');
    expect(wheelReading({ deltaX: 0.5, deltaY: -14 })).toBe('zoom');
  });

  it('reads a swipe that goes more sideways than up or down as a move of the map', () => {
    expect(wheelReading({ deltaX: 12, deltaY: 1 })).toBe('pan');
    expect(wheelReading({ deltaX: -8, deltaY: 0 })).toBe('pan');
  });
});

describe('wheelZoomFactor — a gentle step, never a leap', () => {
  it('moves a whole click 1.15 times nearer or farther', () => {
    expect(wheelZoomFactor(-100)).toBeCloseTo(1 / 1.15, 6);
    expect(wheelZoomFactor(100)).toBeCloseTo(1.15, 6);
  });

  it('never moves one event more than a whole click, however big the device makes it', () => {
    expect(wheelZoomFactor(496.55)).toBeCloseTo(1.15, 6);
    expect(wheelZoomFactor(-2_000)).toBeCloseTo(1 / 1.15, 6);
  });

  it('moves a small step by its share, so a swipe zooms smoothly', () => {
    const small = wheelZoomFactor(4);
    expect(small).toBeGreaterThan(1);
    expect(small).toBeLessThan(1.02);
    // Ten small steps are one step ten times as long.
    expect(small ** 10).toBeCloseTo(wheelZoomFactor(40), 6);
  });

  it('leaves the view where it is for no step', () => {
    expect(wheelZoomFactor(0)).toBe(1);
  });

  it('counts a wheel that reports lines or pages as the same whole steps', () => {
    // Three lines are one click; a page is one click.
    expect(wheelZoomFactor(3, 'line')).toBeCloseTo(1.15, 6);
    expect(wheelZoomFactor(-3, 'line')).toBeCloseTo(1 / 1.15, 6);
    expect(wheelZoomFactor(1, 'line')).toBeCloseTo(1.15 ** (1 / 3), 6);
    expect(wheelZoomFactor(1, 'page')).toBeCloseTo(1.15, 6);
  });
});

describe('zoomAbout — the ground under the pointer stays under it', () => {
  const view = { target: { east: 0, north: 0 }, distance: 100 };
  const limits = { nearest: 10, farthest: 400 };

  it('zooms in toward the pointer: the point keeps its share of the way to the target', () => {
    const next = zoomAbout(view, { east: 40, north: -20 }, 0.5, limits);
    expect(next.distance).toBe(50);
    // The target moves half the way to the point, so the point stays on the same screen spot.
    expect(next.target.east).toBeCloseTo(20, 9);
    expect(next.target.north).toBeCloseTo(-10, 9);
  });

  it('zooms out from the pointer the same way back', () => {
    const near = zoomAbout(view, { east: 40, north: -20 }, 0.5, limits);
    const back = zoomAbout(near, { east: 40, north: -20 }, 2, limits);
    expect(back.distance).toBeCloseTo(100, 9);
    expect(back.target.east).toBeCloseTo(0, 9);
    expect(back.target.north).toBeCloseTo(0, 9);
  });

  it('stops at the nearest and the farthest the camera may stand, and moves only that far', () => {
    const far = zoomAbout(view, { east: 40, north: 0 }, 100, limits);
    expect(far.distance).toBe(400);
    expect(far.target.east).toBeCloseTo(40 + (0 - 40) * 4, 9);
    const near = zoomAbout(view, { east: 40, north: 0 }, 0.001, limits);
    expect(near.distance).toBe(10);
    expect(near.target.east).toBeCloseTo(40 + (0 - 40) * 0.1, 9);
  });

  it('at a limit already, moves nothing', () => {
    const at = { target: { east: 5, north: 5 }, distance: 400 };
    expect(zoomAbout(at, { east: 40, north: 0 }, 2, limits)).toEqual(at);
  });

  it('with the pointer on ground far past where the camera stands (the horizon), zooms about the point looked at', () => {
    // Twice the camera's distance off is still the pointer's; past it, the horizon's.
    const at = zoomAbout(view, { east: 200, north: 0 }, 0.5, limits);
    expect(at.target.east).toBeCloseTo(100, 9);
    const past = zoomAbout(view, { east: 200.5, north: 0 }, 0.5, limits);
    expect(past.target).toEqual({ east: 0, north: 0 });
    expect(past.distance).toBe(50);
  });

  it('with no ground under the pointer (the sky), zooms about the point looked at', () => {
    const next = zoomAbout(view, null, 0.5, limits);
    expect(next.distance).toBe(50);
    expect(next.target).toEqual({ east: 0, north: 0 });
  });
});

describe('viewAfterSun — closing the sun gives the person their view back', () => {
  const before = { target: { east: 3, north: 4 }, distance: 60, tilt: 0.6, turn: 1.2 };
  const sun = { target: { east: 0, north: 0 }, distance: 300, tilt: 1.3, turn: -0.4 };

  it('goes back to the view the person had, when they did not move the sun’s view', () => {
    expect(viewAfterSun(before, sun, sun)).toEqual(before);
    // A hair's difference is the camera settling, not the person.
    const settled = { ...sun, distance: 300.004, turn: -0.400_01 };
    expect(viewAfterSun(before, sun, settled)).toEqual(before);
  });

  it('keeps the view the person moved to while the sun was open', () => {
    const turned = { ...sun, turn: 0.9 };
    expect(viewAfterSun(before, sun, turned)).toEqual(turned);
    const zoomed = { ...sun, distance: 120 };
    expect(viewAfterSun(before, sun, zoomed)).toEqual(zoomed);
    const moved = { ...sun, target: { east: 12, north: 0 } };
    expect(viewAfterSun(before, sun, moved)).toEqual(moved);
  });

  it('with no view kept from before, keeps the view as it is', () => {
    expect(viewAfterSun(null, sun, sun)).toEqual(sun);
  });
});

describe('viewMeeting — loading never moves a view the person moved (A6 c)', () => {
  const load = (view: string, measured: boolean, pictured: boolean) => ({
    view,
    measured,
    pictured,
  });

  it.each([
    ['the first view: set at once', null, load('top', false, false), false, 'set'],
    ['the first view, the person quick: still set', null, load('top', true, true), true, 'set'],
    ['a view picked: flown to', load('top', true, true), load('3d', true, true), false, 'fly'],
    [
      'a view picked after a move: flown to',
      load('top', true, true),
      load('3d', true, true),
      true,
      'fly',
    ],
    [
      'the bars measured, the view untouched: fitted again',
      load('top', false, false),
      load('top', true, false),
      false,
      'fit',
    ],
    [
      'the picture in, the view untouched: fitted again',
      load('top', true, false),
      load('top', true, true),
      false,
      'fit',
    ],
    [
      'the bars measured after a move: kept',
      load('top', false, false),
      load('top', true, false),
      true,
      'keep',
    ],
    [
      'the picture in after a move: kept',
      load('top', true, false),
      load('top', true, true),
      true,
      'keep',
    ],
    ['nothing new: kept', load('3d', true, true), load('3d', true, true), false, 'keep'],
    [
      'the bars gone again (none measured): kept',
      load('3d', true, true),
      load('3d', false, true),
      false,
      'keep',
    ],
    [
      'the picture gone again (a new one loading): kept',
      load('3d', true, true),
      load('3d', true, false),
      false,
      'keep',
    ],
  ] as const)('%s', (_, was, now, moved, meeting) => {
    expect(viewMeeting(was, now, moved)).toBe(meeting);
  });
});

describe('zoomEndsOf — Zoom in and Zoom out go grey at a limit (A8)', () => {
  const limits = { nearest: 20, farthest: 400 };

  it.each([
    ['at the nearest', 20, true, false],
    ['a hair off the nearest (the camera settling)', 20.1, true, false],
    ['one small step out from the nearest', 21, false, false],
    ['between the limits', 100, false, false],
    ['one small step in from the farthest', 395, false, false],
    ['a hair off the farthest (the camera settling)', 399, false, true],
    ['at the farthest', 400, false, true],
    ['past the farthest (a frame that stands it farther)', 450, false, true],
    ['nearer than the nearest', 10, true, false],
  ])('%s', (_, distance, nearest, farthest) => {
    expect(zoomEndsOf(distance, limits)).toEqual({ nearest, farthest });
  });

  it('with no room between the limits, both go grey', () => {
    expect(zoomEndsOf(50, { nearest: 50, farthest: 50 })).toEqual({
      nearest: true,
      farthest: true,
    });
  });
});

describe('twoFingerReading — two fingers up or down tilt the 3D view, as on every map (A3)', () => {
  const start = { a: { x: 100, y: 400 }, b: { x: 200, y: 400 } };
  const moved = (da: [number, number], db: [number, number]) => ({
    a: { x: 100 + da[0], y: 400 + da[1] },
    b: { x: 200 + db[0], y: 400 + db[1] },
  });

  it.each([
    ['still', [0, 0], [0, 0], 'undecided'],
    ['a small start, under a finger’s jitter', [2, -6], [1, -7], 'undecided'],
    ['both up together', [0, -30], [2, -28], 'tilt'],
    ['both down together', [-3, 25], [1, 30], 'tilt'],
    ['both up, a little sideways', [8, -30], [9, -29], 'tilt'],
    ['both up and as much sideways (a diagonal move)', [20, -30], [20, -30], 'map'],
    ['apart (a pinch out)', [-30, 0], [30, 0], 'map'],
    ['apart up and down (a pinch along the screen)', [0, -30], [0, 30], 'map'],
    ['one up, one still (a twist about a finger)', [0, -30], [0, 0], 'map'],
    ['both up, one twice as far (spreading as they go)', [0, -15], [0, -45], 'map'],
    ['both sideways together (a move)', [30, 2], [30, -2], 'map'],
  ] as const)('%s', (_, da, db, reading) => {
    expect(twoFingerReading(start, moved(da as [number, number], db as [number, number]))).toBe(
      reading,
    );
  });
});

describe('twoFingerTilt — how far two fingers tilt the view', () => {
  it.each([
    ['no move', 0, 0],
    ['up a whole screen: a quarter turn toward the horizon', -800, Math.PI / 2],
    ['up half a screen', -400, Math.PI / 4],
    ['down half a screen: toward straight down', 400, -Math.PI / 4],
  ])('%s', (_, dy, tilt) => {
    expect(twoFingerTilt(dy, 800)).toBeCloseTo(tilt, 9);
  });

  it('tilts nothing on a screen with no height', () => {
    expect(twoFingerTilt(-100, 0)).toBe(0);
  });
});

import type { RoofStepState } from '@raylinea/domain';
import { describe, expect, it } from 'vitest';
import { footHolderOf, type StudioOpenFacts, studioOnTop } from '../../src/react/studio-on-top';

const IDLE: RoofStepState = { kind: 'idle', roof: null, picked: null, said: null };
const NONE: StudioOpenFacts = {
  lineUp: 'closed',
  lidar: 'off',
  rows: false,
  panel: 'none',
  picturesOpen: false,
  viewOpen: false,
  sheetOpen: false,
  sun: 'closed',
  sunHeld: false,
  sunCalendar: false,
  stairsPlacing: false,
  ownPicture: 'none',
  road: 'closed',
  step: IDLE,
};

/** The foot is held in the one order the way back closes in. */
describe('footHolderOf', () => {
  it.each([
    // what is open → who holds the foot
    ['nothing', {}, 'bar'],
    ['the road view, open: its photo is not at a desktop’s foot', { road: 'open' }, 'bar'],
    ['the road view’s line-up sheet, over the road view', { road: 'lining' }, 'roadlineup'],
    ['the road view’s line-up sheet, over Roofs', { road: 'lining', panel: 'roofs' }, 'roadlineup'],
    ['the line-up sheet', { lineUp: 'sheet', sun: 'bar' }, 'lineup'],
    ['Match a corner: the bar’s note', { lineUp: 'match' }, 'bar'],
    [
      'a roof’s sheet in LiDAR, over the sun bar',
      { lidar: 'on', sheetOpen: true, sun: 'bar' },
      'sheet',
    ],
    ['the picker, over a sheet', { panel: 'picker', sheetOpen: true }, 'picker'],
    ['Roofs, over the sun bar', { panel: 'roofs', sun: 'bar' }, 'roofs'],
    ['a roof’s sheet, over the sun bar', { sheetOpen: true, sun: 'bar' }, 'sheet'],
    ['the sun chart: the bar stays under it', { sun: 'chart' }, 'sun'],
    [
      'the calendar over the strip: the strip stays under it',
      { sun: 'bar', sunCalendar: true },
      'sun',
    ],
    [
      'LiDAR with no scan yet, with the sun: the sun bar holds the foot, its notes go above it',
      { lidar: 'on', sun: 'bar' },
      'sun',
    ],
    ['LiDAR alone', { lidar: 'on' }, 'lidar'],
    ['LiDAR’s rows open at a phone’s foot: they hold it', { lidar: 'on', rows: true }, 'rows'],
    [
      'on a wide screen the rows never fold and hold no foot: the strip does (L23)',
      { lidar: 'on', sun: 'bar', sunHeld: true },
      'sun',
    ],
    [
      'a roof’s sheet over the rows at the foot',
      { lidar: 'on', rows: true, sheetOpen: true },
      'sheet',
    ],
    ['the menus hold no foot', { picturesOpen: true, viewOpen: true }, 'bar'],
  ] as const)('%s', (_why, open, holder) => {
    expect(footHolderOf({ ...NONE, ...open })).toBe(holder);
  });
});

/** Back closes the top thing first: over the street photo big, the strip opened on it (board frame 11). */
describe('studioOnTop, with the street photo big', () => {
  it.each([
    // what is open → what Back closes, in order
    ['the strip over the big photo', { road: 'big', sun: 'bar' }, ['sun', 'roadbig', 'road']],
    [
      'the chart and the calendar over it',
      { road: 'big', sun: 'chart', sunCalendar: true },
      ['calendar', 'chart', 'sun', 'roadbig', 'road'],
    ],
    ['the big photo alone', { road: 'big' }, ['roadbig', 'road']],
    ['the line-up sheet over everything', { road: 'lining' }, ['roadlineup', 'roadbig', 'road']],
    ['beside the design: the order as ever', { road: 'open', sun: 'bar' }, ['sun', 'road']],
    ['with no road view: the order as ever', { sun: 'bar', panel: 'roofs' }, ['roofs', 'sun']],
  ] as const)('%s', (_why, open, order) => {
    expect(studioOnTop({ ...NONE, ...open })).toEqual(order);
  });

  it('gives the strip the foot over the big photo', () => {
    expect(footHolderOf({ ...NONE, road: 'big', sun: 'bar' })).toBe('sun');
  });
});

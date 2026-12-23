import { describe, expect, it } from 'vitest';
import {
  compassWayOf,
  type LidarMoment,
  lidarFootOf,
  lidarHintOf,
  lidarStatusOf,
} from '../../src/studio/lidar-say';
import { LIDAR_START, type LidarView } from '../../src/studio/site-view';

/**
 * What LiDAR says (board frames 5, 10–17): one instruction under the head, one
 * message with one action at the foot, never both for the same thing.
 */

const ON: LidarView = { ...LIDAR_START, on: true };
const MOMENT: LidarMoment = {
  view: ON,
  scanIn: true,
  canEdit: true,
  sheetOpen: false,
  draggedM: null,
  holding: false,
  onScan: false,
  movedM: null,
  placed: null,
  roofsOnly: false,
};
const at = (more: Partial<LidarMoment>) => ({ ...MOMENT, ...more });

describe('the instruction under the head', () => {
  it.each([
    ['LiDAR opens: the first tip', {}, { kind: 'open' }],
    ['the person pressed once: it goes', { view: { ...ON, tipGone: true } }, null],
    ['the scan still loading: nothing', { scanIn: false }, null],
    ['LiDAR off: nothing', { view: LIDAR_START }, null],
    ['a reader', { canEdit: false }, { kind: 'reader' }],
    [
      'a reader who pressed once, or saw it on this device before: it goes too (L1)',
      { canEdit: false, view: { ...ON, tipGone: true } },
      null,
    ],
    ['a reader with a roof’s sheet open', { canEdit: false, sheetOpen: true }, null],
    ['a roof’s sheet open, nothing in hand', { sheetOpen: true }, null],
    ['a finger holds the roof', { sheetOpen: true, holding: true }, { kind: 'now_drag' }],
    ['dragging', { sheetOpen: true, draggedM: 1.4049 }, { kind: 'moving', metres: 1.4 }],
    [
      'the magnet holds the drag on the scan',
      { sheetOpen: true, draggedM: 4.3, onScan: true },
      { kind: 'on_scan' },
    ],
  ] as const)('%s', (_, more, hint) => {
    expect(lidarHintOf(at(more as Partial<LidarMoment>))).toEqual(hint);
  });
});

describe('the message at the foot', () => {
  it.each([
    ['nothing to say', {}, null],
    [
      'after a move: Moved, with Undo',
      { sheetOpen: true, movedM: 1.4 },
      { kind: 'moved', metres: 1.4 },
    ],
    ['during the next drag, it steps aside', { sheetOpen: true, movedM: 1.4, draggedM: 0.2 }, null],
    ['the sheet closed: it goes with it', { movedM: 1.4 }, null],
    ['a reader is never asked to act', { canEdit: false, sheetOpen: true, movedM: 1.4 }, null],
    ['the scan not in yet', { scanIn: false, sheetOpen: true, movedM: 1.4 }, null],
    [
      'the system placed roofs: said once, with no Undo',
      { placed: 3 },
      { kind: 'placed', count: 3 },
    ],
    ['a roof’s sheet open: the note steps aside', { placed: 3, sheetOpen: true }, null],
    [
      'a move just made is said over the placing',
      { placed: 3, sheetOpen: true, movedM: 1.4 },
      { kind: 'moved', metres: 1.4 },
    ],
    ['a reader gets no note: nothing was written', { placed: 3, canEdit: false }, null],
    [
      'Sunlight on a small device: it says the roofs alone are coloured (S2.6)',
      { view: { ...ON, look: 'sunlight' }, roofsOnly: true },
      { kind: 'roofs_only' },
    ],
    [
      'a reader is told so too',
      { view: { ...ON, look: 'sunlight' }, roofsOnly: true, canEdit: false },
      { kind: 'roofs_only' },
    ],
    ['Sunlight off: nothing to say of it', { roofsOnly: true }, null],
    [
      'the placing is said first, while it is said',
      { view: { ...ON, look: 'sunlight' }, roofsOnly: true, placed: 2 },
      { kind: 'placed', count: 2 },
    ],
    [
      'a roof’s sheet open: it steps aside',
      { view: { ...ON, look: 'sunlight' }, roofsOnly: true, sheetOpen: true },
      null,
    ],
  ] as const)('%s', (_, more, foot) => {
    expect(lidarFootOf(at(more as Partial<LidarMoment>))).toEqual(foot);
  });
});

describe('where the picked roofs stand', () => {
  const base = {
    picked: 1,
    fitsIn: true,
    away: false,
    heightOff: false,
    beyondM: null,
    shift: null,
    scanHeightM: 9,
    unclear: false,
    noScanRoof: false,
  };
  it.each([
    ['nothing picked', { picked: 0 }, null],
    ['the fits not in yet', { fitsIn: false }, null],
    ['on the scan, at its height: nothing to say, never “matches”', {}, null],
    [
      'off the scan',
      { away: true, shift: { east: 3, north: 3 } },
      { kind: 'off', shift: { east: 3, north: 3 }, scanHeightM: null },
    ],
    ['at another height', { heightOff: true }, { kind: 'off', shift: null, scanHeightM: 9 }],
    ['an unclear read: never “matches”', { unclear: true }, { kind: 'unclear' }],
    [
      'an unclear read at another height: unclear, not off',
      { unclear: true, heightOff: true },
      { kind: 'unclear' },
    ],
    ['no read at all: no scan roof here', { noScanRoof: true }, { kind: 'no_scan_roof' }],
    [
      'off the scan with an unclear read: unclear, nothing moves on it',
      { away: true, unclear: true, shift: { east: 3, north: 3 } },
      { kind: 'unclear' },
    ],
    [
      'off the scan with no read under it: off, with the way to it',
      { away: true, noScanRoof: true, shift: { east: 3, north: 3 } },
      { kind: 'off', shift: { east: 3, north: 3 }, scanHeightM: null },
    ],
    [
      'the scan’s building past Match’s reach, at another height too',
      { beyondM: 5, heightOff: true },
      { kind: 'beyond_reach', reachM: 5 },
    ],
  ] as const)('%s', (_, more, status) => {
    expect(lidarStatusOf({ ...base, ...more })).toEqual(status);
  });
});

describe('the way a shift points', () => {
  it.each([
    [{ east: 0, north: 1 }, 'north'],
    [{ east: 3, north: 3 }, 'north_east'],
    [{ east: 1, north: 0 }, 'east'],
    [{ east: 1, north: -1 }, 'south_east'],
    [{ east: 0, north: -2 }, 'south'],
    [{ east: -1, north: -1 }, 'south_west'],
    [{ east: -1, north: 0.1 }, 'west'],
    [{ east: -1, north: 1 }, 'north_west'],
    [{ east: 0.38, north: 1 }, 'north'],
    [{ east: 0.42, north: 1 }, 'north_east'],
  ] as const)('%o points %s', (shift, way) => {
    expect(compassWayOf(shift)).toBe(way);
  });
});

import { describe, expect, it } from 'vitest';
import { partOnlyOf, sunShadeShownOf } from '../../src/studio/site-sun-shown';

/**
 * What the time strip shows of a roof's shade (board frames 3, 8 and 9): its shade
 * line by how the site data's read stands, and the day line's lighter tone.
 */

describe('what the strip’s shade line shows (board frames 3, 8 and 9)', () => {
  const stretch = {
    from: { hour: 7, minute: 0, hhmm: '07:00' },
    to: { hour: 8, minute: 0, hhmm: '08:00' },
    fromShare: 0,
    toShare: 0.1,
  };
  const none = { part: [], whole: [] };
  const part = { part: [stretch], whole: [] };
  const all = { part: [stretch], whole: [stretch] };
  /** As drawn: with the stretches only part of the roof is in shade. */
  const drawn = {
    none: { ...none, partOnly: [] },
    part: { ...part, partOnly: [stretch] },
    all: { ...all, partOnly: [] },
  };
  it.each([
    ['the site data on its way', 'loading', null, null, { kind: 'loading' }],
    ['the site data did not come', 'failed', null, null, { kind: 'failed' }],
    ['no height data for this roof: no row', 'ready', null, null, { kind: 'none' }],
    [
      'known, with no shade',
      'ready',
      none,
      null,
      { kind: 'known', ...drawn.none, heightFar: null },
    ],
    [
      'known, part of the roof',
      'ready',
      part,
      null,
      { kind: 'known', ...drawn.part, heightFar: null },
    ],
    [
      'known, all of the roof',
      'ready',
      all,
      null,
      { kind: 'known', ...drawn.all, heightFar: null },
    ],
    // The roofs' own shade is worked from the design while the data is asked again.
    [
      'known while the data is asked again',
      'loading',
      part,
      null,
      { kind: 'known', ...drawn.part, heightFar: null },
    ],
    [
      'known, the roof far under the map: the shade is in doubt (D3)',
      'ready',
      part,
      'above',
      { kind: 'known', ...drawn.part, heightFar: 'above' },
    ],
    [
      'the data on its way: no doubt is said of a shade not shown',
      'loading',
      null,
      'above',
      { kind: 'loading' },
    ],
  ] as const)('%s', (_, read, shade, far, shown) => {
    expect(sunShadeShownOf(read, shade, far)).toEqual(shown);
  });
});

describe('the stretches only part of the roof is in shade (the day line’s lighter tone)', () => {
  const clock = (hour: number) => ({
    hour,
    minute: 0,
    hhmm: `${String(hour).padStart(2, '0')}:00`,
  });
  /** A stretch from one hour to another of a day that runs 06:00 to 18:00. */
  const at = (from: number, to: number) => ({
    from: clock(from),
    to: clock(to),
    fromShare: (from - 6) / 12,
    toShare: (to - 6) / 12,
  });
  it.each([
    ['no shade', [], [], []],
    ['part alone: all of it', [at(6, 10)], [], [at(6, 10)]],
    [
      'all of the roof for the whole stretch: none of it is part alone',
      [at(6, 10)],
      [at(6, 10)],
      [],
    ],
    ['all of it at the start: the rest', [at(6, 10)], [at(6, 8)], [at(8, 10)]],
    ['all of it at the end: what comes before', [at(14, 18)], [at(16, 18)], [at(14, 16)]],
    ['all of it in the middle: each side of it', [at(6, 12)], [at(8, 9)], [at(6, 8), at(9, 12)]],
    [
      'two stretches, all of it twice in one',
      [at(6, 12), at(15, 18)],
      [at(6, 7), at(10, 11)],
      [at(7, 10), at(11, 12), at(15, 18)],
    ],
  ])('%s', (_, part, whole, only) => {
    expect(partOnlyOf({ part, whole })).toEqual(only);
  });
});

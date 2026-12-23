import { describe, expect, it } from 'vitest';
import {
  sunFigureOf,
  sunlightKeyAt,
  sunlightKeyOf,
  sunYieldOf,
} from '../../src/studio/site-sun-shown';

/**
 * The Sunlight key (the LiDAR board, L5, L21): its high end is the place's full sun;
 * its low end leaves out the lowest twentieth of the roof cells, rounded down to the whole per cent,
 * as the Heights key leaves out a pit. It shows only once every roof cell is in, so it never moves
 * while the cells come.
 */

describe('the Sunlight key’s ends', () => {
  const cells = (...shares: number[]) => Float32Array.from(shares);
  it.each([
    ['no roof cell worked', cells(Number.NaN, Number.NaN), true, null],
    ['no roof cell at all', cells(), true, null],
    ['one cell: from it to full sun', cells(0.734), true, { low: 0.73, high: 1 }],
    [
      'the lowest twentieth is left out: one deep-shade corner of twenty cells',
      cells(0.1, ...Array.from({ length: 19 }, () => 0.8)),
      true,
      { low: 0.8, high: 1 },
    ],
    [
      'two of twenty in deep shade: the second one stands',
      cells(0.1, 0.25, ...Array.from({ length: 18 }, () => 0.8)),
      true,
      { low: 0.25, high: 1 },
    ],
    [
      'cells off the roofs count for nothing',
      cells(Number.NaN, 0.5, Number.NaN),
      true,
      { low: 0.5, high: 1 },
    ],
    ['rounded down to the whole per cent', cells(0.596), true, { low: 0.59, high: 1 }],
    [
      'a whole per cent stays itself, whatever the float',
      cells(0.07),
      true,
      { low: 0.07, high: 1 },
    ],
    [
      'every cell in full sun: the low end stays a whole per cent under it, so the colours keep their order',
      cells(1, 1),
      true,
      { low: 0.99, high: 1 },
    ],
    ['the cells still coming: no key yet', cells(0.5, 0.6), false, null],
  ] as const)('%s', (_, roofCells, complete, key) => {
    expect(sunlightKeyOf(roofCells, complete)).toEqual(key);
  });
});

describe('one unit for Sunlight: kWh/kWp, else the share (L5, R19)', () => {
  it.each([
    // The kWh figure keeps its share: a roof's sheet says both, from the one figure.
    ['a place with a yield: kWh per kWp', 0.91, 1754, { kind: 'kwh', kwh: 1596, share: 0.91 }],
    ['full sun: the place’s whole yield', 1, 1764, { kind: 'kwh', kwh: 1764, share: 1 }],
    ['no yield for the place: the share', 0.91, null, { kind: 'share', share: 0.91 }],
  ] as const)('%s', (_, share, yieldPerKwp, figure) => {
    expect(sunFigureOf(share, yieldPerKwp)).toEqual(figure);
  });
});

describe('a metre’s place on the key', () => {
  const key = { low: 0.3, high: 0.6 };
  it.each([
    ['the lowest at the shade end', 0.3, 0],
    ['the middle in the middle', 0.45, 0.5],
    ['the highest at the sun end', 0.6, 1],
    ['below the key held at its end', 0.2, 0],
    ['above the key held at its end', 0.7, 1],
  ])('%s', (_, share, at) => {
    expect(sunlightKeyAt(key, share)).toBeCloseTo(at, 9);
  });

  it('a key with one value colours every metre at the sun end', () => {
    expect(sunlightKeyAt({ low: 0.73, high: 0.73 }, 0.73)).toBe(1);
  });
});

describe('a share of the year’s sun in kWh per kWp, before system losses (S2.6, R20)', () => {
  it.each([
    ['full sun: the place’s whole yield', 1, 1754, 1754],
    ['91 %: its share, to the whole kWh', 0.91, 1754, 1596],
    ['no sun', 0, 1754, 0],
    ['no yield for the place: none', 0.91, null, null],
  ] as const)('%s', (_, share, yieldPerKwp, kwh) => {
    expect(sunYieldOf(share, yieldPerKwp)).toBe(kwh);
  });
});

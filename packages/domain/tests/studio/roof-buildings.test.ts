import { describe, expect, it } from 'vitest';
import { buildingsOf, draggedOntoScan, roofsMoved } from '../../src/studio/roof-buildings';
import { outlinesApart } from '../../src/studio/roof-touch';
import { box, designOf, roofOf, SHED, stairOn, TERRACE } from './roof-meet-support';
import { fitsFor, scanOf } from './scan-fit-support';
import { boxOf } from './site-support';

/**
 * LiDAR's Move (board frames 11–14): roofs that touch are one building, moved as one
 * piece; Match the scan finds where the scan sees each building and hands its flat roofs' heights
 * to the data; Back to as drawn puts them back as the design opened.
 */

describe('roofs that touch, within 30 cm, are one building', () => {
  it.each([
    ['touching', 10, true],
    ['29 cm apart', 10.29, true],
    ['30 cm apart', 10.3, true],
    ['31 cm apart', 10.31, false],
    ['far apart', 20, false],
  ])('%s', (_, west, one) => {
    const design = designOf(TERRACE, roofOf('next', box(west, 0, 4, 8)));
    expect(buildingsOf(design).length).toBe(one ? 1 : 2);
  });

  it('overlapping outlines are 0 apart', () => {
    expect(outlinesApart(box(0, 0, 4, 4), box(2, 2, 4, 4))).toBe(0);
  });

  it('what stands on a roof goes with its building, but never names a chip', () => {
    const design = designOf(TERRACE, stairOn(box(2, 2, 3, 3)), roofOf('far', box(30, 0, 5, 5)));
    expect(buildingsOf(design)).toEqual([
      { roofs: [0], members: [0, 1] },
      { roofs: [2], members: [2] },
    ]);
  });

  it('a chain of touching roofs is one building, however it is drawn', () => {
    const design = designOf(
      roofOf('a', box(0, 0, 4, 4)),
      roofOf('c', box(8, 0, 4, 4)),
      roofOf('b', box(4, 0, 4, 4)),
    );
    expect(buildingsOf(design)).toEqual([{ roofs: [0, 1, 2], members: [0, 1, 2] }]);
  });
});

describe('several roofs moved as one', () => {
  it('each roof and what stands on it moves once, to the centimetre', () => {
    const design = designOf(TERRACE, stairOn(box(2, 2, 3, 3)), SHED);
    const { document, fault } = roofsMoved(design, [0, 2], { east: 1.234, north: -0.5 });
    expect(fault).toBeNull();
    expect(document.roofs[1]?.corners[0]).toEqual({ east: 3.23, north: 1.5 });
    expect(document.roofs[2]?.corners[0]).toEqual({ east: 11.23, north: -0.5 });
  });

  it('a move past the ground’s reach says so', () => {
    expect(roofsMoved(designOf(TERRACE), [0], { east: 9_000, north: 0 }).fault).toBe('too_far');
  });
});

describe('where the scan sees each building', () => {
  const scan = scanOf([{ ring: boxOf(3, 2, 13, 10), heightM: 9 }]);

  it('a roof traced 3 m west and 2 m south of its building is found there, with its height', () => {
    const [fit] = fitsFor(designOf(TERRACE), scan);
    expect(fit?.shift?.east).toBeCloseTo(3, 1);
    expect(fit?.shift?.north).toBeCloseTo(2, 1);
    const read = fit?.reads.terrace;
    expect(read?.kind === 'roof' ? read.heightM : null).toBeCloseTo(9, 0);
    expect(fit?.ranges.terrace).toEqual({ lowM: 9, highM: 9 });
  });

  it('a roof already on its building is left where it is', () => {
    expect(fitsFor(designOf(roofOf('on', boxOf(3, 2, 13, 10))), scan)[0]?.shift).toBeNull();
  });

  it('a building more than 5 m off is not looked for', () => {
    expect(fitsFor(designOf(roofOf('away', boxOf(-20, -20, -12, -12))), scan)[0]?.shift).toBeNull();
  });

  it.each([
    ['4.8 m east: found there', 4.8, 4.8, false],
    ['5 m east: found there', 5, 5, false],
    ['7 m east: past the reach, not moved', 7, null, true],
    ['12 m east: past the reach, not moved', 12, null, true],
  ])('the scan’s building %s', (_, east, found, beyond) => {
    const [fit] = fitsFor(
      designOf(TERRACE),
      scanOf([{ ring: boxOf(east, 0, east + 10, 8), heightM: 9 }]),
    );
    expect(fit?.beyondReach).toBe(beyond);
    if (found === null) expect(fit?.shift).toBeNull();
    else expect(fit?.shift?.east).toBeCloseTo(found, 0);
  });

  it('with no scan building at all, nothing moves', () => {
    expect(fitsFor(designOf(TERRACE), scanOf([]))[0]?.shift).toBeNull();
  });

  it('the map lined up moves where the scan sees it', () => {
    const [fit] = fitsFor(designOf(TERRACE), scan, { east: -3, north: -2, lift: 0 });
    expect(fit?.shift).toBeNull();
  });

  it('a campus: each building finds its own place by its own shift', () => {
    const campus = scanOf([
      { ring: boxOf(3, 2, 13, 10), heightM: 9 },
      { ring: boxOf(30, 0, 36, 6), heightM: 4 },
      { ring: boxOf(-30, -20, -22, -12), heightM: 12 },
    ]);
    const design = designOf(
      TERRACE,
      roofOf('b', boxOf(31, 1, 37, 7)),
      roofOf('c', boxOf(-30, -20, -22, -12)),
    );
    const fits = fitsFor(design, campus);
    expect(fits[0]?.shift?.east).toBeCloseTo(3, 1);
    expect(fits[1]?.shift?.east).toBeCloseTo(-1, 1);
    expect(fits[1]?.shift?.north).toBeCloseTo(-1, 1);
    expect(fits[2]?.shift).toBeNull();
  });
});

describe('the magnet on a drag pulls a building onto the scan', () => {
  const fit = { east: 3, north: 2 };
  it.each([
    ['within a metre: pulled onto the scan', { east: 2.4, north: 1.5 }, fit, true, fit, true],
    ['at a metre: still pulled', { east: 2, north: 2 }, fit, true, fit, true],
    [
      'past a metre: where the finger is',
      { east: 1.9, north: 2 },
      fit,
      true,
      { east: 1.9, north: 2 },
      false,
    ],
    [
      'the magnet off: where the finger is',
      { east: 2.9, north: 2 },
      fit,
      false,
      { east: 2.9, north: 2 },
      false,
    ],
    [
      'the scan sees it nowhere else',
      { east: 0.2, north: 0 },
      null,
      true,
      { east: 0.2, north: 0 },
      false,
    ],
  ] as const)('%s', (_, by, at, magnet, moved, onScan) => {
    expect(draggedOntoScan(by, at, magnet)).toEqual({ by: moved, onScan });
  });
});

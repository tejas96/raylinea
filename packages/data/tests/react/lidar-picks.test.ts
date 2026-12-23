import { IN_FORMATS, type Roof, type StudioDocument } from '@raylinea/domain';
import { type BuildingScanFit, buildingsOf } from '@raylinea/domain/studio-kernel';
import { describe, expect, it } from 'vitest';
import { lidarPicksOf } from '../../src/react/lidar-picks';

/** What LiDAR says of the roof whose sheet is open, against the scan. */
const FACTS = { ...IN_FORMATS.roof, storeyHeightM: IN_FORMATS.storeyHeightM };
const box = (west: number, south: number): Roof['corners'] => [
  { east: west, north: south },
  { east: west + 8, north: south },
  { east: west + 8, north: south + 6 },
  { east: west, north: south + 6 },
];
const roofOf = (id: string, west: number, height: Roof['height'] = null): Roof => ({
  id,
  corners: box(west, 0),
  edges: ['traced', 'traced', 'traced', 'traced'],
  tracedOn: 'sky',
  height,
});
const fitOf = (id: string, heightM: number, shift: BuildingScanFit['shift'] = null, clear = true) =>
  ({
    shift,
    beyondReach: false,
    reads: { [id]: { kind: 'roof', heightM, slopeDeg: 0, facingDeg: null, clear } },
    ranges: {},
  }) as unknown as BuildingScanFit;
const designOf = (...roofs: Roof[]): StudioDocument =>
  ({ schemaVersion: 1, picture: 'sky', drawnOn: null, roofs, pictureScale: 1 }) as StudioDocument;

function picks(document: StudioDocument, fits: BuildingScanFit[], sheetRoof = 0) {
  const buildings = buildingsOf(document);
  const result = lidarPicksOf({
    document,
    sheetRoof,
    editable: true,
    buildings,
    fits,
    facts: FACTS,
    heightOf: (index) => document.roofs[index]?.height?.metres ?? 3,
  });
  return { ...result, status: result.sheet?.status ?? null };
}

describe('a height the system set from its read is never off (C11)', () => {
  it.each([
    [
      'the system’s 9.3 from a 9.25 read',
      { metres: 9.3, setBy: 'system', tier: 'derived' } as const,
      false,
    ],
    ['a person’s 9.6 against a 9.25 read', { metres: 9.6, setBy: 'person' } as const, true],
  ])('%s: off %s', (_why, height, off) => {
    const design = designOf(roofOf('a', 0, height));
    const result = picks(design, [fitOf('a', 9.25)]);
    expect(result.status?.kind === 'off').toBe(off);
  });
});

describe('what the read says, never “matches” where it cannot (B1, FB)', () => {
  const system = { metres: 9.3, setBy: 'system', tier: 'derived' } as const;
  it.each([
    ['a clear read at its height: nothing to say', fitOf('a', 9.3), undefined],
    ['an unclear read', fitOf('a', 16.08, null, false), 'unclear'],
    [
      'no read where it stands',
      { shift: null, beyondReach: false, reads: {}, ranges: {} },
      'no_scan_roof',
    ],
  ] as const)('%s: %s', (_why, fit, kind) => {
    const design = designOf(roofOf('a', 0, system));
    const result = picks(design, [fit as BuildingScanFit]);
    expect(result.status?.kind).toBe(kind);
  });
});

it('a roof off the scan with an unclear read: unclear', () => {
  const design = designOf(roofOf('a', 0, { metres: 9.3, setBy: 'system', tier: 'derived' }));
  const result = picks(design, [fitOf('a', 16, { east: 3, north: 0 }, false)]);
  expect(result.status?.kind).toBe('unclear');
});

it('a small part with no read, or an unclear one, never speaks for its building (review #2)', () => {
  const main = roofOf('a', 0, { metres: 9.3, setBy: 'system', tier: 'derived' });
  const tank: Roof = {
    ...roofOf('t', 0),
    corners: [
      { east: 1, north: 1 },
      { east: 2, north: 1 },
      { east: 2, north: 2 },
      { east: 1, north: 2 },
    ],
    on: 'a',
    kind: { is: 'stair_room', setBy: 'person' },
  };
  const design = designOf(main, tank);
  const fit = {
    ...fitOf('a', 9.3),
    reads: { a: { kind: 'roof', heightM: 9.3, slopeDeg: 0, facingDeg: null, clear: true } },
  } as unknown as BuildingScanFit;
  expect(picks(design, [fit]).status).toBeNull();
  const unclearTank = {
    ...fit,
    reads: {
      ...fit.reads,
      t: { kind: 'roof', heightM: 11, slopeDeg: 30, facingDeg: 0, clear: false },
    },
  } as unknown as BuildingScanFit;
  expect(picks(design, [unclearTank]).status).toBeNull();
});

describe('the sheet’s roof and what Move takes', () => {
  it.each([
    ['a roof on its own: Move the roof', [roofOf('a', 0)], 0, 'roof', [0]],
    [
      'a roof of a building with two roofs: Move the building',
      [roofOf('a', 0), { ...roofOf('b', 8) }],
      1,
      'building',
      [0, 1],
    ],
  ] as const)('%s', (_, roofs, sheetRoof, moves, lit) => {
    const result = picks(designOf(...roofs), [], sheetRoof);
    expect(result.sheet?.moves).toBe(moves);
    expect(result.picked).toEqual(lit);
  });

  it('no sheet open: nothing lit, nothing said', () => {
    const design = designOf(roofOf('a', 0));
    const result = lidarPicksOf({
      ...{ document: design, sheetRoof: null, editable: true, buildings: buildingsOf(design) },
      ...{ fits: [], facts: FACTS, heightOf: () => 3 },
    });
    expect(result).toMatchObject({ picked: [], sheet: null });
  });
});

describe('the warning mark and Back to automatic (B4, M4, M9)', () => {
  const clearFit = (id: string, shift: BuildingScanFit['shift'] = null) => fitOf(id, 9, shift);
  it.each([
    ['a clear read: no mark', clearFit('a'), false],
    ['an unclear read: the mark', fitOf('a', 9, null, false), true],
    [
      'no scan roof under it: the mark',
      { shift: null, beyondReach: false, cover: 0, reads: {}, ranges: {} },
      true,
    ],
    [
      'its building past the reach: the mark',
      { shift: null, beyondReach: true, cover: 0.3, reads: {}, ranges: {} },
      true,
    ],
  ] as const)('%s', (_why, fit, warn) => {
    const design = designOf(roofOf('a', 0));
    expect(picks(design, [fit as BuildingScanFit]).warned.includes(0)).toBe(warn);
  });

  it.each([
    ['the system’s place and height: nothing to hand back', designOf(roofOf('a', 0)), false],
    ['a height the person set', designOf(roofOf('a', 0, { metres: 9, setBy: 'person' })), true],
    [
      'a place the person set',
      { ...designOf(roofOf('a', 0)), truePlaceBy: { a: 'person' as const } },
      true,
    ],
    [
      'an old design with the roof moved by hand on a picture (review #4)',
      { ...designOf(roofOf('a', 0)), shiftBy: { straight_down: { a: { east: 1, north: 0 } } } },
      true,
    ],
  ] as const)('%s: Back to automatic %s', (_why, design, mine) => {
    expect(picks(design as StudioDocument, [clearFit('a')]).sheet?.mine).toBe(mine);
  });
});

describe('a roof far from the scan’s height carries the warning mark (D3)', () => {
  it.each([
    ['a person’s 6.1 against a clear 23.0 read', 6.1, 23, true, [0]],
    ['a person’s 9.6 against a clear 9.25 read', 9.6, 9.25, true, []],
    ['a person’s 21.5 against a clear 23.0 read: far at 1.5', 21.5, 23, true, [0]],
    ['a person’s 21.6 against a clear 23.0 read: near', 21.6, 23, true, []],
    ['a person’s 24.5 against a clear 23.0 read: far above the scan', 24.5, 23, true, [0]],
    ['an unclear read: warned as before', 23, 23, false, [0]],
  ])('%s', (_why, metres, scanM, clear, warned) => {
    const design = designOf(roofOf('a', 0, { metres, setBy: 'person' }));
    expect(picks(design, [fitOf('a', scanM, null, clear)]).warned).toEqual(warned);
  });
});

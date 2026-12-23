import { describe, expect, it } from 'vitest';
import {
  ROAD_SIDES,
  type RoadPhoto,
  roadAsks,
  roadFirstSide,
  roadPhotosBySide,
} from '../../src/studio/road-sides';

const square = (half: number) => [
  { east: -half, north: -half },
  { east: half, north: -half },
  { east: half, north: half },
  { east: -half, north: half },
];
const HOUSE = [square(6)];
const RADIANS = Math.PI / 180;
/** A photo `m` metres from the house's middle at a bearing, clockwise from north. */
const at = (id: string, bearing: number, m: number): RoadPhoto => ({
  id,
  east: Math.sin(bearing * RADIANS) * m,
  north: Math.cos(bearing * RADIANS) * m,
});
const everySees = () => true;

describe('where the provider is asked', () => {
  it('is 10, 25, 45 and 70 m out from the middle of each side of the box round the roofs', () => {
    // Two roofs: the box round them runs 30 m west to 40 m east, 10 m south to 20 m north.
    const asks = roadAsks([
      [
        { east: -30, north: -10 },
        { east: 10, north: -10 },
        { east: 10, north: 5 },
      ],
      [
        { east: 0, north: 0 },
        { east: 40, north: 0 },
        { east: 40, north: 20 },
      ],
    ]);
    expect(asks).toHaveLength(16);
    expect(asks).toEqual(
      expect.arrayContaining([
        { east: 5, north: 30 },
        { east: 5, north: 90 },
        { east: 50, north: 5 },
        { east: 110, north: 5 },
        { east: 5, north: -20 },
        { east: 5, north: -80 },
        { east: -40, north: 5 },
        { east: -100, north: 5 },
      ]),
    );
  });
});

/**
 * The photos the map provider really holds round three houses, on the site's ground. Austin, Texas
 * and the first Sangli house (asked on 2026-12-03) by bearing and metres from the house's middle.
 * The Sangli block (asked on 2026-12-04) is 72 m long: its street photos stand far from its middle,
 * near its walls, and none stands to its south.
 */
const AUSTIN = [
  at('okz0', 56, 54.7),
  at('XcPV', 74, 36.2),
  at('5C9U', 87, 29.7),
  at('vpjk', 105, 25.7),
  at('dCiT', 156, 23.8),
  at('YAaA', 178, 17),
  at('acHc', 214, 14.6),
  at('SFLz', 248, 18.4),
  at('GAvx', 266, 25.9),
  at('OWt0', 275, 34.7),
];
const SANGLI = [
  at('zhPb', 23, 21.5),
  at('5N-1', 356, 21.6),
  at('tp4R', 67, 39.1),
  at('e1DT', 177, 29.6),
  at('znk5', 257, 31),
];
const BLOCK = [
  [
    { east: -11.03, north: 8.8 },
    { east: -11.26, north: -11.57 },
    { east: 39.83, north: -12.56 },
    { east: 40.24, north: 8.21 },
  ],
  [
    { east: -16.33, north: 16.67 },
    { east: -12.58, north: 8.78 },
    { east: -11.45, north: 8.79 },
    { east: -11.66, north: -10.1 },
    { east: -14.32, north: -10.05 },
    { east: -21.46, north: -13.35 },
    { east: -22.46, north: -11.2 },
    { east: -23.3, north: -11.19 },
    { east: -32.27, north: 9.02 },
  ],
];
const BLOCK_PHOTOS: readonly RoadPhoto[] = [
  { id: 'g5pT', east: -11.8, north: 48 },
  { id: 'b2UR', east: 9.9, north: 46.5 },
  { id: '5yLB', east: 20.1, north: 46.6 },
  { id: 'Uxz-', east: 50.1, north: 42.9 },
  { id: 'aizM', east: -41.9, north: 40.6 },
  { id: 'fdER', east: -51.4, north: 37.6 },
  { id: 'KlU3', east: -79.8, north: 25.5 },
  { id: 'dv3p', east: -100.5, north: -27 },
  { id: '0iqe', east: 100.8, north: 0.4 },
  { id: '5AD8', east: 111.1, north: 2.3 },
];

describe('the photo for each side', () => {
  it('is the nearest on that side: Austin has east, south and west, and none to the north', () => {
    const sides = roadPhotosBySide(HOUSE, AUSTIN, everySees);
    expect(sides.north).toBeNull();
    expect(sides.east?.id).toBe('vpjk');
    expect(sides.south?.id).toBe('acHc');
    expect(sides.west?.id).toBe('SFLz');
  });

  it('is measured from the walls, never from the middle: a long block has its east and west photos', () => {
    // The east photo stands 100 m from the block's middle and 61 m from its east wall.
    const sides = roadPhotosBySide(BLOCK, BLOCK_PHOTOS, everySees);
    expect(sides.north?.id).toBe('g5pT');
    expect(sides.east?.id).toBe('0iqe');
    expect(sides.west?.id).toBe('KlU3');
    expect(sides.south).toBeNull();
  });

  it('is told by where the photo stands, never by which ask found it', () => {
    // The ask to the north of the Austin house answered with a photo to its west.
    const sides = roadPhotosBySide(HOUSE, [at('SFLz', 248, 18.4)], everySees);
    expect(sides.north).toBeNull();
    expect(sides.west?.id).toBe('SFLz');
  });

  it.each([
    [10, 11, 'north'],
    [11, 10, 'east'],
  ] as const)(
    'off a corner, %i m east and %i m north of it, stands on the %s side: the one it faces more squarely',
    (east, north, side) => {
      const photo = { id: 'p', east: 6 + east, north: 6 + north };
      const sides = roadPhotosBySide(HOUSE, [photo], everySees);
      expect(ROAD_SIDES.filter((name) => sides[name] !== null)).toEqual([side]);
    },
  );

  it('is first a photo that sees the roof', () => {
    const sides = roadPhotosBySide(BLOCK, BLOCK_PHOTOS, (photo) => photo.id !== 'KlU3');
    expect(sides.west?.id).toBe('dv3p');
  });

  it('is the nearest all the same when none sees the roof: a side is off only with no photo', () => {
    const sides = roadPhotosBySide(HOUSE, SANGLI, (photo) => photo.id === 'zhPb');
    expect(sides.north?.id).toBe('zhPb');
    expect(sides.east?.id).toBe('tp4R');
    expect(sides.south?.id).toBe('e1DT');
    expect(sides.west?.id).toBe('znk5');
  });

  it.each([
    [89.9, 'p'],
    [90.1, undefined],
  ] as const)('reaches 90 m from the walls: a photo %f m out gives %s', (out, id) => {
    const photo = { id: 'p', east: 0, north: 6 + out };
    expect(roadPhotosBySide(HOUSE, [photo], everySees).north?.id).toBe(id);
  });

  it('follows the walls of a house that lies at an angle: a photo in the empty corner of its box has a side', () => {
    // A long house from south-west to north-east; a street along its north-west wall, 8 m out.
    const turned = [
      [
        { east: -20, north: -22 },
        { east: -18, north: -24 },
        { east: 22, north: 16 },
        { east: 20, north: 18 },
      ],
    ];
    const sides = roadPhotosBySide(turned, [{ id: 'p', east: -8, north: 6 }], everySees);
    expect(ROAD_SIDES.filter((name) => sides[name] !== null)).toHaveLength(1);
  });

  it('is no photo that stands on a roof', () => {
    const sides = roadPhotosBySide(HOUSE, [{ id: 'p', east: 1, north: 2 }], everySees);
    expect(ROAD_SIDES.every((name) => sides[name] === null)).toBe(true);
  });

  it('asks about a photo once, however many asks found it', () => {
    let asked = 0;
    roadPhotosBySide(HOUSE, [at('p', 0, 20), at('p', 0, 20), at('p', 0, 20)], () => {
      asked += 1;
      return false;
    });
    expect(asked).toBe(1);
  });
});

describe('the side the road view opens on', () => {
  it('is the one whose photo stands nearest the house', () => {
    const sides = roadPhotosBySide(HOUSE, AUSTIN, everySees);
    expect(roadFirstSide(HOUSE, sides)).toBe('south');
  });

  it('is none with no photo', () => {
    expect(roadFirstSide(HOUSE, { north: null, east: null, south: null, west: null })).toBeNull();
  });
});

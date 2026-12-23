import { describe, expect, it } from 'vitest';
import type { GroundPoint } from '../../src/studio/ground';
import { type FaceToMeet, facesMet } from '../../src/studio/roof-faces-meet';
import { handFaceLowSideOf } from '../../src/studio/roof-hand-face-set';
import { type RoofLine, roofCut } from '../../src/studio/roof-lines';
import { p, RECT } from './roof-kernel-support';

/** Faces traced or drawn on one roof meet at one height (the pencil plan's 4.2). */

const line = (...points: [number, number][]): RoofLine => points.map(([e, n]) => p(e, n));
const LATITUDE = 17;
const SLOPE = 20;
const ELL = [p(0, 0), p(12, 0), p(12, 6), p(6, 6), p(6, 12), p(0, 12)];
const MANSARD = [p(0, 0), p(10, 0), p(10, 8), p(0, 8)];

function traced(
  outline: readonly GroundPoint[],
  lines: readonly RoofLine[],
  slopeOf: (face: number) => FaceToMeet['slopeDeg'] = () => SLOPE,
): FaceToMeet[] {
  return roofCut(outline, lines).faces.map((corners, i) => ({
    corners,
    lowSide: handFaceLowSideOf(outline, corners, LATITUDE),
    slopeDeg: slopeOf(i),
    byPerson: false,
  }));
}

/** The most two faces stand apart at a point they share, in metres. */
function apart(met: ReturnType<typeof facesMet>): number {
  const seen = new Map<string, number[]>();
  for (const face of met) {
    face.corners.forEach((corner, k) => {
      const key = `${corner.east.toFixed(2)},${corner.north.toFixed(2)}`;
      seen.set(key, [...(seen.get(key) ?? []), face.heights[k] as number]);
    });
  }
  return Math.max(...[...seen.values()].map((ups) => Math.max(...ups) - Math.min(...ups)));
}

const rise = Math.tan((SLOPE * Math.PI) / 180);

describe('faces meet at one height', () => {
  it.each([
    ['a gable by one line', RECT, [line([0, 3], [10, 3])], [SLOPE, SLOPE], 3 * rise],
    [
      'a hip by five lines',
      RECT,
      [
        line([3, 3], [7, 3]),
        line([0, 0], [3, 3]),
        line([0, 6], [3, 3]),
        line([10, 0], [7, 3]),
        line([10, 6], [7, 3]),
      ],
      [SLOPE, SLOPE, SLOPE, SLOPE],
      3 * rise,
    ],
    [
      'an L with a valley',
      ELL,
      [line([3, 3], [12, 3]), line([3, 3], [3, 12]), line([6, 6], [3, 3]), line([0, 0], [3, 3])],
      [SLOPE, SLOPE, SLOPE, SLOPE],
      3 * rise,
    ],
  ])(
    '%s: every face at its slope, the ridge at its height',
    (_name, outline, lines, slopes, top) => {
      const met = facesMet(outline, traced(outline, lines));
      expect(apart(met)).toBeLessThan(1e-9);
      expect(met.map((face) => face.slopeDeg)).toEqual(
        slopes.map((slope) => expect.closeTo(slope, 6)),
      );
      expect(Math.max(...met.flatMap((face) => face.heights))).toBeCloseTo(top, 6);
    },
  );

  it('a line off the middle: the faces meet, so their slopes differ, both eaves low', () => {
    const met = facesMet(RECT, traced(RECT, [line([0, 2], [10, 2])]));
    expect(apart(met)).toBeLessThan(1e-9);
    const slopes = met.map((face) => face.slopeDeg).sort((a, b) => a - b);
    expect(slopes[0]).toBeLessThan(SLOPE);
    expect(slopes[1]).toBeGreaterThan(SLOPE);
    expect(Math.min(...met.flatMap((face) => face.heights))).toBe(0);
  });

  it('a hip traced by hand, off by up to 20 cm: the faces meet, their slopes stay near', () => {
    const lines = [
      line([3.1, 2.9], [6.85, 3.1]),
      line([0, 0], [3.1, 2.9]),
      line([0, 6], [3.1, 2.9]),
      line([10, 0], [6.85, 3.1]),
      line([10, 6], [6.85, 3.1]),
    ];
    const met = facesMet(RECT, traced(RECT, lines));
    expect(apart(met)).toBeLessThan(1e-9);
    for (const face of met) expect(Math.abs(face.slopeDeg - SLOPE)).toBeLessThan(1);
  });

  it('a mansard ring: the top, with no outside edge, lies flat at the ring’s height', () => {
    const ring = [
      line([2, 2], [8, 2]),
      line([8, 2], [8, 6]),
      line([8, 6], [2, 6]),
      line([2, 6], [2, 2]),
      line([0, 0], [2, 2]),
      line([10, 0], [8, 2]),
      line([10, 8], [8, 6]),
      line([0, 8], [2, 6]),
    ];
    const met = facesMet(MANSARD, traced(MANSARD, ring));
    expect(apart(met)).toBeLessThan(1e-9);
    const top = met.find((face) => face.slopeDeg < 1e-6);
    expect(top?.heights.every((up) => Math.abs(up - 2 * rise) < 1e-9)).toBe(true);
  });

  it('a butterfly: both faces turned down to the middle line, it is the low line', () => {
    const faces = traced(RECT, [line([0, 3], [10, 3])]).map((face) => ({
      ...face,
      lowSide: face.corners.findIndex(
        (corner, i) =>
          Math.abs(corner.north - 3) < 1e-9 &&
          Math.abs((face.corners[(i + 1) % face.corners.length] as GroundPoint).north - 3) < 1e-9,
      ),
    }));
    const met = facesMet(RECT, faces);
    expect(apart(met)).toBeLessThan(1e-9);
    for (const face of met) {
      face.corners.forEach((corner, k) => {
        const up = face.heights[k] as number;
        expect(up).toBeCloseTo(corner.north === 3 ? 0 : 3 * rise, 9);
      });
    }
  });

  it('one face of a gable set by a person: the other meets it at the ridge', () => {
    const faces = traced(RECT, [line([0, 3], [10, 3])]).map((face, i) =>
      i === 0 ? { ...face, slopeDeg: 30, byPerson: true } : face,
    );
    const met = facesMet(RECT, faces);
    expect(met[0]?.slopeDeg).toBeCloseTo(30, 1);
    expect(met[1]?.slopeDeg).toBeCloseTo(30, 1);
  });

  it('a corner of a face on another’s side is put in that side, so they meet there too', () => {
    const lower = {
      corners: [p(0, 0), p(10, 0), p(10, 3), p(0, 3)],
      lowSide: 0,
      slopeDeg: SLOPE,
      byPerson: false,
    };
    const left = {
      corners: [p(0, 3), p(5, 3), p(5, 6), p(0, 6)],
      lowSide: 2,
      slopeDeg: SLOPE,
      byPerson: false,
    };
    const right = {
      corners: [p(5, 3), p(10, 3), p(10, 6), p(5, 6)],
      lowSide: 2,
      slopeDeg: SLOPE,
      byPerson: false,
    };
    const met = facesMet(RECT, [lower, left, right]);
    expect(met[0]?.corners).toContainEqual(p(5, 3));
    expect(apart(met)).toBeLessThan(1e-9);
  });
});

describe('faces that rest on faces', () => {
  it('a stack of three faces stands the same whichever order they are drawn in', () => {
    const box = (south: number) => [p(0, south), p(10, south), p(10, south + 2), p(0, south + 2)];
    const outline = [p(0, 0), p(10, 0), p(10, 6), p(0, 6)];
    const faces = [0, 2, 4].map((south) => ({
      corners: box(south),
      lowSide: 0,
      slopeDeg: SLOPE,
      byPerson: false,
    }));
    const top = (met: ReturnType<typeof facesMet>) =>
      Math.max(...met.flatMap((face) => face.heights));
    expect(top(facesMet(outline, faces))).toBeCloseTo(6 * rise, 9);
    expect(top(facesMet(outline, [...faces].reverse()))).toBeCloseTo(6 * rise, 9);
  });
});

import { describe, expect, it } from 'vitest';
import type { Roof } from '../../src/studio/document';
import type { GroundPoint } from '../../src/studio/ground';
import { facesWithout, handFaces } from '../../src/studio/roof-cuts';
import { facesFollowing } from '../../src/studio/roof-line-follow';
import {
  handlesClearOfLines,
  lineRoofOf,
  onEdgeOrLine,
  type RoofLine,
  roofCut,
  roofLinesOf,
} from '../../src/studio/roof-lines';
import { ringAreaM2 } from '../../src/studio/roof-polygons';
import { p, RECT, T_ROOF } from './roof-kernel-support';

/** Lines traced on a roof cut it into faces (the pencil plan's 4.1). */

const line = (...points: [number, number][]): RoofLine => points.map(([e, n]) => p(e, n));
const area = (faces: readonly (readonly GroundPoint[])[]) =>
  faces.reduce((sum, face) => sum + ringAreaM2(face), 0);
/** A 12 × 12 L whose wings are 6 m wide. */
const ELL = [p(0, 0), p(12, 0), p(12, 6), p(6, 6), p(6, 12), p(0, 12)];
const MANSARD = [p(0, 0), p(10, 0), p(10, 8), p(0, 8)];
const RING = [
  line([2, 2], [8, 2]),
  line([8, 2], [8, 6]),
  line([8, 6], [2, 6]),
  line([2, 6], [2, 2]),
];
const CORNER_LINES = [
  line([0, 0], [2, 2]),
  line([10, 0], [8, 2]),
  line([10, 8], [8, 6]),
  line([0, 8], [2, 6]),
];

describe('lines cut a roof into faces', () => {
  it.each([
    ['a rectangle by one line: a gable', RECT, [line([0, 3], [10, 3])], 2],
    ['a rectangle by a line off the middle', RECT, [line([0, 2], [10, 2])], 2],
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
      4,
    ],
    [
      'an L by two ridges, a valley and a hip',
      ELL,
      [line([3, 3], [12, 3]), line([3, 3], [3, 12]), line([6, 6], [3, 3]), line([0, 0], [3, 3])],
      4,
    ],
    [
      'a T by a ridge, a stem and two valleys',
      T_ROOF,
      [
        line([0, 8.5], [12, 8.5]),
        line([6, 0], [6, 8.5]),
        line([4, 6], [6, 8]),
        line([8, 6], [6, 8]),
      ],
      5,
    ],
    ['a mansard ring and its corner lines', MANSARD, [...RING, ...CORNER_LINES], 5],
    [
      'a line past the roof and one across it',
      RECT,
      [line([-1, 3], [11, 3]), line([5, -1], [5, 7])],
      4,
    ],
    ['a bent line from edge to edge', RECT, [line([0, 2], [4, 4], [10, 4])], 2],
  ])('%s', (_name, outline, lines, count) => {
    const cut = roofCut(outline, lines);
    expect(cut.faces).toHaveLength(count);
    expect(cut.loose).toEqual([]);
    expect(area(cut.faces)).toBeCloseTo(ringAreaM2(outline), 6);
  });

  it.each([
    ['a line in the middle that meets nothing', [line([3, 3], [7, 3])], [0]],
    ['a line from the edge that ends inside', [line([0, 3], [5, 3])], [0]],
    [
      'a ring of lines that meets no edge',
      RING.map((each) => each.map((q) => ({ east: q.east, north: q.north * 0.75 }))),
      [0, 1, 2, 3],
    ],
  ])('%s is loose and cuts nothing', (_name, lines, loose) => {
    const cut = roofCut(RECT, lines);
    expect(cut.faces).toHaveLength(1);
    expect(cut.loose).toEqual(loose);
    // A loose end left on the edge is no corner of the face.
    expect(cut.faces[0]).toHaveLength(4);
  });

  it('a ring of lines is cut in once a line joins it to the outline', () => {
    expect(roofCut(MANSARD, [...RING, line([0, 0], [2, 2])]).faces).toHaveLength(2);
  });

  it('a roof with a hole: the hole is cut out of the face it lies in, as for any face', () => {
    const cut = roofCut(RECT, [line([0, 3], [10, 3])]);
    const faces = handFaces(
      RECT,
      cut.faces.map((corners) => ({ corners, lowSide: 0, slopeDeg: 0, byPerson: false })),
    );
    const left = facesWithout(faces, [p(2, 1), p(4, 1), p(4, 2), p(2, 2)]);
    expect(left.reduce((sum, face) => sum + face.areaM2, 0)).toBeCloseTo(58, 6);
  });
});

const roofOf = (
  corners: readonly GroundPoint[],
  faces?: readonly (readonly GroundPoint[])[],
): Roof => ({
  id: 'r',
  corners,
  edges: corners.map(() => 'traced'),
  tracedOn: 'sky',
  height: null,
  shape: {
    is: 'any',
    setBy: 'person',
    ...(faces === undefined
      ? {}
      : {
          faces: faces.map((each) => ({
            corners: each,
            slope: { degrees: 20, setBy: 'system' as const },
            lowSide: 0,
          })),
        }),
  },
});

describe('the lines of a roof, read back from its faces', () => {
  it('a gable has its one ridge', () => {
    const roof = roofOf(RECT, roofCut(RECT, [line([0, 3], [10, 3])]).faces);
    expect(roofLinesOf(roof)).toEqual(
      [[p(0, 3), p(10, 3)]].map((each) => expect.arrayContaining(each)),
    );
  });

  it('a line crossed by another is still the one line it was traced as', () => {
    const roof = roofOf(RECT, roofCut(RECT, [line([0, 3], [10, 3]), line([5, 0], [5, 6])]).faces);
    const lines = roofLinesOf(roof);
    expect(lines).toHaveLength(2);
    expect(
      lines
        .map((each) =>
          Math.hypot(
            (each[1]?.east ?? 0) - (each[0]?.east ?? 0),
            (each[1]?.north ?? 0) - (each[0]?.north ?? 0),
          ),
        )
        .sort(),
    ).toEqual([10, 6].sort());
  });

  it('a roof with no faces has no lines', () => {
    expect(roofLinesOf(roofOf(RECT))).toEqual([]);
  });

  it('a point on a line or on the edge counts; one inside does not', () => {
    const roof = roofOf(RECT, roofCut(RECT, [line([0, 3], [10, 3])]).faces);
    expect([p(4, 3), p(10, 1), p(4, 2)].map((at) => onEdgeOrLine(roof, at))).toEqual([
      true,
      true,
      false,
    ]);
  });
});

describe('the roof a line lands on', () => {
  const base = { schemaVersion: 1, picture: null, drawnOn: null, pictureScale: 1 } as const;
  const top = { ...roofOf([p(2, 2), p(4, 2), p(4, 4), p(2, 4)]), id: 't' };
  const hole = {
    ...roofOf([p(6, 2), p(8, 2), p(8, 4), p(6, 4)]),
    id: 'h',
    kind: { is: 'hole', setBy: 'person' },
  } as Roof;
  const document = { ...base, roofs: [roofOf(RECT), top, hole] } as never;
  it.each([
    ['inside the roof', [p(1, 1), p(9, 1)], 0],
    ['inside the roof on top: the top one', [p(2.5, 2.5), p(3, 3)], 1],
    ['across the roof on top and the roof under it', [p(1, 1), p(3, 3)], 0],
    ['inside a hole: the roof it is cut in', [p(6.5, 2.5), p(7, 3)], 0],
    ['partly off every roof', [p(1, 1), p(12, 1)], null],
    ['no point yet', [], null],
  ])('%s', (_name, points, roof) => {
    expect(lineRoofOf(document, points)).toBe(roof);
  });
});

describe('faces follow the outline when its corners move', () => {
  it('a gable’s ridge end on a moved corner’s edge keeps its share along that edge', () => {
    const faces = roofCut(RECT, [line([0, 3], [10, 3])]).faces.map((corners) => ({
      corners,
      slope: { degrees: 20, setBy: 'system' as const },
      lowSide: 0,
    }));
    const moved = [p(0, 0), p(12, 0), p(12, 8), p(0, 6)];
    const after = facesFollowing(RECT, moved, faces);
    const points = after.flatMap((face) => face.corners);
    expect(points).toContainEqual(p(12, 4));
    expect(points).toContainEqual(p(0, 3));
    expect(points).not.toContainEqual(p(10, 3));
  });

  it('a changed corner count leaves the faces as they were', () => {
    const faces = [{ corners: RECT, slope: { degrees: 20, setBy: 'system' as const }, lowSide: 0 }];
    expect(facesFollowing(RECT, [...RECT, p(-1, 3)], faces)).toEqual(faces);
  });
});

describe('the move and turn handles step aside from a line', () => {
  const gable = roofOf(RECT, roofCut(RECT, [line([0, 3], [10, 3])]).faces);
  // The arrows stand at the faces' middles, (5, 1.5) and (5, 4.5).
  const clearOf = (at: GroundPoint) =>
    Math.min(
      Math.abs(at.north - 3),
      Math.hypot(at.east - 5, at.north - 1.5),
      Math.hypot(at.east - 5, at.north - 4.5),
    );
  it.each([
    ['on the ridge', p(2, 3)],
    ['a little off the ridge', p(2, 3.2)],
    ['on a face’s arrow', p(5, 4.6)],
    ['between the ridge and an arrow', p(5, 3.8)],
  ])('a handle %s moves a room clear of the line and the arrows', (_name, at) => {
    const handles = handlesClearOfLines({ move: at, turn: p(9, 5), outside: 'none' }, gable, 1);
    expect(clearOf(handles.move)).toBeGreaterThanOrEqual(1 - 1e-9);
    expect(
      Math.hypot(handles.move.east - at.east, handles.move.north - at.north),
    ).toBeLessThanOrEqual(2);
  });

  it('the turn handle keeps a room from the move handle too', () => {
    const handles = handlesClearOfLines(
      { move: p(2, 3), turn: p(2.2, 3.1), outside: 'none' },
      gable,
      1,
    );
    expect(
      Math.hypot(handles.turn.east - handles.move.east, handles.turn.north - handles.move.north),
    ).toBeGreaterThanOrEqual(1 - 1e-9);
    expect(clearOf(handles.turn)).toBeGreaterThanOrEqual(1 - 1e-9);
  });

  it('a handle clear of the line and the arrows stays', () => {
    const at = p(2, 5.5);
    expect(handlesClearOfLines({ move: at, turn: p(9, 5), outside: 'none' }, gable, 1).move).toBe(
      at,
    );
  });

  it('a roof with no faces keeps its handles', () => {
    const handles = { move: p(5, 3), turn: p(7, 3), outside: 'none' } as const;
    expect(handlesClearOfLines(handles, roofOf(RECT), 1)).toBe(handles);
  });

  it('a roof of one face drawn by hand: the move handle steps off its arrow', () => {
    const one = roofOf(RECT, [RECT]);
    const handles = handlesClearOfLines({ move: p(5, 3), turn: p(9, 5), outside: 'none' }, one, 1);
    expect(Math.hypot(handles.move.east - 5, handles.move.north - 3)).toBeGreaterThanOrEqual(
      1 - 1e-9,
    );
  });
});

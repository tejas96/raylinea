import { describe, expect, it } from 'vitest';
import { roadCameraOf, roadNearClipped, roadScreenOf } from '../../src/studio/road-camera';
import {
  roadEdgeOnPhoto,
  roadFacingEdges,
  roadLineInBox,
  roadLineUpEdge,
} from '../../src/studio/road-outline';

/**
 * What the road view draws on the photo: the roof's top edge on the sides
 * that face the camera, and the two grips of the edge a person drags.
 */

/** A roof 10 m east by 8 m north, 6 m up, its corners counter-clockwise. */
const RING = [
  { east: 0, north: 0 },
  { east: 10, north: 0 },
  { east: 10, north: 8 },
  { east: 0, north: 8 },
];
const ROOF = { ring: RING, topM: 6 };
const LINE_UP = { east: 0, north: 0, lift: 0 };
/** A lens on the north street, 2.5 m up. */
const STREET = { east: 5, north: 28, heightM: 2.5 };
/** A photo on the street 20 m north of the roof's north edge, looking south at it. */
const cameraOf = (headingDeg: number, photo = { east: 5, north: 28 }) =>
  roadCameraOf({
    photo,
    streetM: 0,
    headingDeg,
    pitchDeg: 5,
    zoom: 1,
    width: 1200,
    height: 800,
    lineUp: LINE_UP,
  });
const ends = (edges: ReturnType<typeof roadFacingEdges>) =>
  edges.map((edge) => [edge.from.east, edge.from.north, edge.to.east, edge.to.north]);

describe('the sides of the roof that face the camera', () => {
  it.each([
    ['north of it', { east: 5, north: 28 }, [[10, 8, 0, 8]]],
    ['south of it', { east: 5, north: -20 }, [[0, 0, 10, 0]]],
    ['east of it', { east: 30, north: 4 }, [[10, 0, 10, 8]]],
    [
      'off its north-east corner: two sides',
      { east: 30, north: 28 },
      [
        [10, 0, 10, 8],
        [10, 8, 0, 8],
      ],
    ],
    [
      'on the line of its north edge: that edge is seen end on, not drawn',
      { east: 30, north: 8 },
      [[10, 0, 10, 8]],
    ],
  ])('%s', (_, eye, seen) => {
    expect(ends(roadFacingEdges({ ...eye, heightM: 2.5 }, [ROOF]))).toEqual(seen);
  });

  it('are the same sides when the corners run the other way round', () => {
    const clockwise = { ring: [...RING].reverse(), topM: 6 };
    expect(ends(roadFacingEdges(STREET, [clockwise]))).toEqual([[0, 8, 10, 8]]);
  });

  it('stand at the roof’s own height', () => {
    const [edge] = roadFacingEdges(STREET, [ROOF]);
    expect(edge?.from.up).toBe(6);
    expect(edge?.to.up).toBe(6);
  });

  it('are none for a roof of two corners', () => {
    expect(roadFacingEdges(STREET, [{ ring: RING.slice(0, 2), topM: 6 }])).toEqual([]);
  });
});

describe('an edge behind a body is not drawn', () => {
  /** An L: its notch at the south-west faces north and west, behind the L's own north arm. */
  const L = {
    ring: [
      { east: 0, north: 4 },
      { east: 4, north: 4 },
      { east: 4, north: 0 },
      { east: 10, north: 0 },
      { east: 10, north: 8 },
      { east: 0, north: 8 },
    ],
    topM: 6,
  };
  const south = [0, 4, 4, 4];

  it('from the north street: the notch’s south-facing edge faces away, the north edge shows', () => {
    expect(ends(roadFacingEdges(STREET, [L]))).toEqual([[10, 8, 0, 8]]);
  });

  it('from the south-east: the notch’s edge faces the eye, but the arm in front hides it', () => {
    const eye = { east: 30, north: -6, heightM: 2.5 };
    expect(ends(roadFacingEdges(eye, [L]))).not.toContainEqual(south);
    // From over the roofs nothing hides: the same eye, higher than the top, sees it.
    expect(ends(roadFacingEdges({ ...eye, heightM: 20 }, [L]))).toContainEqual(south);
  });

  it('a lower body in front hides nothing of a taller roof’s edge', () => {
    const shed = {
      ring: [
        { east: 2, north: 12 },
        { east: 8, north: 12 },
        { east: 8, north: 16 },
        { east: 2, north: 16 },
      ],
      topM: 3,
    };
    expect(ends(roadFacingEdges(STREET, [ROOF, shed]))).toContainEqual([10, 8, 0, 8]);
    // As tall as the roof, it hides the roof's edge behind it.
    const tall = { ...shed, topM: 6 };
    expect(ends(roadFacingEdges(STREET, [ROOF, tall]))).not.toContainEqual([10, 8, 0, 8]);
  });
});

describe('a sight line passes over a body, or is stopped by it', () => {
  /** A low edge 20 m south of a raised lens, and an annex half-way between them. */
  const far = {
    ring: [
      { east: 0, north: 0 },
      { east: 10, north: 0 },
      { east: 10, north: 8 },
      { east: 0, north: 8 },
    ],
    topM: 2,
  };
  const annexOf = (topM: number) => ({
    ring: [
      { east: 2, north: 16 },
      { east: 8, north: 16 },
      { east: 8, north: 20 },
      { east: 2, north: 20 },
    ],
    topM,
  });
  // The lens stands 5 m up, over both: the sight line to the far edge is 3.5 m up at the annex.
  const raised = { east: 5, north: 28, heightM: 5 };

  it.each([
    ['an annex 3 m tall: the line passes over it, the edge shows', 3, true],
    ['an annex 4 m tall: the line meets its wall, the edge is hidden', 4, false],
  ])('%s', (_, topM, shows) => {
    const seen = ends(roadFacingEdges(raised, [far, annexOf(topM)]));
    expect(seen.some((edge) => edge[1] === 8 && edge[3] === 8)).toBe(shows);
  });
});

describe('a line that runs behind the lens', () => {
  const camera = cameraOf(180);

  it('is cut where it passes the lens: the rest shows', () => {
    // From the roof's edge to a point 10 m behind the camera.
    const cut = roadNearClipped(
      camera,
      { east: 5, north: 8, up: 6 },
      { east: 5, north: 38, up: 6 },
    );
    expect(cut?.from).toEqual({ east: 5, north: 8, up: 6 });
    // Where the lens stands, at north 28: the lens looks a little up, so the cut leans with it.
    expect(cut?.to.north).toBeGreaterThan(27.5);
    expect(cut?.to.north).toBeLessThan(28.5);
    expect(cut === null ? null : roadScreenOf(camera, cut.to)).not.toBeNull();
  });

  it('is whole when both its ends are in front', () => {
    const from = { east: 0, north: 8, up: 6 };
    const to = { east: 10, north: 8, up: 6 };
    expect(roadNearClipped(camera, from, to)).toEqual({ from, to });
  });

  it('is nothing when all of it is behind', () => {
    const behind = roadNearClipped(
      camera,
      { east: 0, north: 40, up: 6 },
      { east: 10, north: 40, up: 6 },
    );
    expect(behind).toBeNull();
    expect(
      roadEdgeOnPhoto(camera, {
        from: { east: 0, north: 40, up: 6 },
        to: { east: 10, north: 40, up: 6 },
      }),
    ).toBeNull();
  });
});

describe('the part of a line inside the photo’s box', () => {
  const box = { width: 1200, height: 800 };

  it.each([
    ['inside: whole', { a: { x: 100, y: 100 }, b: { x: 500, y: 300 } }, [100, 100, 500, 300]],
    [
      'over both sides: cut to the margin',
      { a: { x: -400, y: 400 }, b: { x: 1600, y: 400 } },
      [8, 400, 1192, 400],
    ],
    [
      'over the top: cut there',
      { a: { x: 600, y: -92 }, b: { x: 600, y: 408 } },
      [600, 8, 600, 408],
    ],
  ])('%s', (_, line, shown) => {
    const cut = roadLineInBox(box, line, 8);
    expect([cut?.a.x, cut?.a.y, cut?.b.x, cut?.b.y]).toEqual(shown);
  });

  it.each([
    ['beside the box', { a: { x: -50, y: 100 }, b: { x: -10, y: 700 } }],
    ['level, above the box', { a: { x: 100, y: -5 }, b: { x: 900, y: -5 } }],
    ['upright, beside the box', { a: { x: 1300, y: 100 }, b: { x: 1300, y: 700 } }],
  ])('is none %s', (_, line) => {
    expect(roadLineInBox(box, line, 8)).toBeNull();
  });
});

describe('the edge a person drags to line the house up', () => {
  const ROOM = { fromSides: 8, apart: 44 };

  it('carries one grip in its middle where two would stand too near', () => {
    const camera = cameraOf(180);
    const edges = roadFacingEdges(camera, [ROOF]);
    const long = roadLineUpEdge(camera, edges, ROOM);
    const [a, b] = long?.grips ?? [];
    const apart = Math.hypot((a?.at.x ?? 0) - (b?.at.x ?? 0), (a?.at.y ?? 0) - (b?.at.y ?? 0));
    // Just room for two; a pixel more asked, and one grip stands in the middle.
    expect(roadLineUpEdge(camera, edges, { fromSides: 8, apart })?.grips).toHaveLength(2);
    const one = roadLineUpEdge(camera, edges, { fromSides: 8, apart: apart + 1 });
    expect(one?.grips).toHaveLength(1);
    expect(one?.grips[0]?.holds.east).toBeCloseTo(5, 6);
  });

  it('is the edge that faces the camera, with a grip a quarter in from each end', () => {
    const camera = cameraOf(180);
    const edge = roadLineUpEdge(camera, roadFacingEdges(camera, [ROOF]), ROOM);
    expect(edge).not.toBeNull();
    const [first, second] = edge?.grips ?? [];
    // Each grip holds a point of the north edge, at the roof's height.
    for (const grip of [first, second]) {
      expect(grip?.holds.north).toBeCloseTo(8, 6);
      expect(grip?.holds.up).toBe(6);
      const back = grip === undefined ? null : roadScreenOf(camera, grip.holds);
      expect(back?.x).toBeCloseTo(grip?.at.x ?? 0, 6);
      expect(back?.y).toBeCloseTo(grip?.at.y ?? 0, 6);
    }
    // Looking south, east is on the left: the line runs across the photo, the grips apart on it.
    expect(first?.holds.east).toBeCloseTo(7.5, 6);
    expect(second?.holds.east).toBeCloseTo(2.5, 6);
  });

  it('of two edges in sight, is the one the photo shows longest', () => {
    // From the north-east, looking at the corner: the north edge is 10 m, the east edge 8 m.
    const camera = cameraOf(225, { east: 25, north: 26 });
    const edge = roadLineUpEdge(camera, roadFacingEdges(camera, [ROOF]), ROOM);
    expect(edge?.grips[0]?.holds.north).toBeCloseTo(8, 6);
  });

  it('is none when the camera looks away from the house', () => {
    const camera = cameraOf(0);
    expect(roadLineUpEdge(camera, roadFacingEdges(camera, [ROOF]), ROOM)).toBeNull();
  });
});

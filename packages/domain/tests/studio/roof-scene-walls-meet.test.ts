import { describe, expect, it } from 'vitest';
import type { Roof } from '../../src/studio/document';
import type { GroundPoint } from '../../src/studio/ground';
import { planeOf, upOn } from '../../src/studio/roof-cuts';
import type { RoofScene } from '../../src/studio/roof-scene';
import { roofSceneOf } from '../../src/studio/roof-scene-build';
import { pointInside } from '../../src/studio/roof-shape';
import { box, designOf, FACTS, kindOf, p, roofOf, SHED, TERRACE } from './roof-meet-support';

/**
 * A sloped roof's walls rise until they meet the roof: along the line they stand on,
 * inside the overhang, nothing is left open between the walls' top and the faces over them — no
 * slot under a gable end, a mansard's steep lower slope or an eave. A wall that closed the end at
 * the drip edge instead, an overhang out from the walls, left the inside of the building in view.
 */

const person = { setBy: 'person' } as const;
/** What is left open counts from a centimetre: a picture's pixel is several. */
const OPEN_M = 0.01;
/** Points looked at along each side of the walls' line. */
const STEPS = 24;

const shaped = (is: string, more: object = {}) =>
  ({ ...SHED, shape: { is, ...person, ...more } }) as Roof;

/** How far a point lies from a segment. */
function farFrom(point: GroundPoint, from: GroundPoint, to: GroundPoint): number {
  const dx = to.east - from.east;
  const dy = to.north - from.north;
  const span = dx * dx + dy * dy;
  const share = Math.min(
    1,
    Math.max(0, ((point.east - from.east) * dx + (point.north - from.north) * dy) / span),
  );
  return Math.hypot(point.east - from.east - dx * share, point.north - from.north - dy * share);
}

/** The highest the roof's faces stand at a point, above the ground; `null` off them. */
function facesTopAt(scene: RoofScene, roof: number, point: GroundPoint): number | null {
  const tops = scene.faces
    .filter((face) => face.roof === roof)
    .filter(
      (face) =>
        pointInside(point, face.corners) ||
        face.corners.some(
          (c, i) =>
            farFrom(point, c, face.corners[(i + 1) % face.corners.length] as GroundPoint) < 1e-6,
        ),
    )
    .map((face) => upOn(planeOf(face.corners), point));
  return tops.length === 0 ? null : Math.max(...tops);
}

/** The highest the walls stand at a point on their line: the body's top, or a wall over it. */
function wallsTopAt(scene: RoofScene, roof: number, point: GroundPoint, bodyTopM: number): number {
  const over = scene.walls
    .filter((wall) => wall.roof === roof && farFrom(point, wall.from, wall.to) < 1e-6)
    .map((wall) => {
      const span = Math.hypot(wall.to.east - wall.from.east, wall.to.north - wall.from.north);
      const share = Math.hypot(point.east - wall.from.east, point.north - wall.from.north) / span;
      return wall.fromTopM + (wall.toTopM - wall.fromTopM) * share;
    });
  return Math.max(bodyTopM, ...over);
}

/** The most that is left open between the walls' top and the roof, along the walls' whole line. */
function mostOpen(scene: RoofScene, roof = 0): number {
  const bodies = scene.prisms.filter((prism) => prism.roof === roof && prism.part === 'body');
  expect(bodies.length).toBeGreaterThan(0);
  let most = 0;
  for (const body of bodies) {
    body.outer.forEach((from, i) => {
      const to = body.outer[(i + 1) % body.outer.length] as GroundPoint;
      for (let step = 1; step < STEPS; step += 1) {
        const share = step / STEPS;
        const point = {
          east: from.east + (to.east - from.east) * share,
          north: from.north + (to.north - from.north) * share,
        };
        const faces = facesTopAt(scene, roof, point);
        if (faces === null) continue;
        most = Math.max(most, faces - wallsTopAt(scene, roof, point, body.topM));
      }
    });
  }
  return most;
}

const sceneOf = (...roofs: Roof[]) => roofSceneOf(designOf(...roofs), FACTS);

describe('a sloped roof’s walls rise until they meet the roof', () => {
  it.each([
    ['a gable', shaped('gable')],
    ['a hip', shaped('hip')],
    ['a shed that slopes one way', shaped('shed')],
    ['a mansard', shaped('mansard')],
    ['a gambrel', shaped('gambrel')],
    ['a butterfly', shaped('butterfly')],
    ['a monitor', shaped('monitor')],
    ['a sawtooth', shaped('sawtooth', { teeth: { count: 3, ...person } })],
    ['a curved roof', shaped('curved')],
    ['a dome', shaped('dome')],
    ['a roof as its material starts', SHED],
  ])('%s leaves nothing open between its walls and its faces', (_, roof) => {
    expect(mostOpen(sceneOf(roof))).toBeLessThan(OPEN_M);
  });

  it.each([
    ['none: the walls stand at the outline', 0],
    ['a wide one', 1.5],
  ])('with an overhang of %s', (_, metres) => {
    const roof = { ...shaped('gable'), overhang: { metres, ...person } } as Roof;
    expect(mostOpen(sceneOf(roof))).toBeLessThan(OPEN_M);
  });

  it('a side with its own overhang, and a raised eave', () => {
    const roof = { ...shaped('gable'), sides: [{}, { overhangM: 1 }, { eaveM: 1 }, {}] } as Roof;
    expect(mostOpen(sceneOf(roof))).toBeLessThan(OPEN_M);
  });

  it('a side another roof meets stands its wall against that roof, closed up to the faces', () => {
    expect(mostOpen(sceneOf(TERRACE, shaped('gable')), 1)).toBeLessThan(OPEN_M);
  });

  it('a roof too small to keep its overhang closes at its outline', () => {
    const porch = roofOf('porch', box(20, 0, 0.8, 4), {
      material: SHED.material,
      shape: { is: 'gable', ...person },
    });
    expect(mostOpen(sceneOf(porch))).toBeLessThan(OPEN_M);
  });

  it('no wall over a body stands out at the drip edge, an overhang out from the walls', () => {
    const scene = sceneOf(shaped('gable'));
    const [body] = scene.prisms.filter((prism) => prism.part === 'body');
    const onLine = (point: GroundPoint) =>
      (body?.outer ?? []).some(
        (from, i) =>
          farFrom(point, from, body?.outer[(i + 1) % body.outer.length] as GroundPoint) < 1e-6,
      );
    const ends = scene.walls.filter((wall) => wall.kind === 'end');
    expect(ends.length).toBeGreaterThan(0);
    for (const wall of ends) expect(onLine(wall.from) && onLine(wall.to)).toBe(true);
  });

  it('an open shed has no walls to meet: its ends still close at the drip edge', () => {
    const carport = { ...shaped('gable'), kind: { is: 'open_shed', ...person } } as Roof;
    const scene = sceneOf(carport);
    expect(scene.prisms.some((prism) => prism.part === 'body')).toBe(false);
    const north = scene.walls.filter((wall) => wall.kind === 'end' && wall.from.north === 8);
    expect(north.length).toBeGreaterThan(0);
  });

  it('no wall rises over a separate part carved out at the roof’s edge', () => {
    const main = roofOf('main', box(0, 0, 12, 8), {
      material: SHED.material,
      shape: { is: 'gable', ...person },
    });
    const part = kindOf('front', 'separate_part', box(5, 0, 2, 2), { partOf: 'main' });
    const scene = sceneOf(main, part);
    const overPart = scene.walls.filter((wall) => {
      const middle = {
        east: (wall.from.east + wall.to.east) / 2,
        north: (wall.from.north + wall.to.north) / 2,
      };
      return wall.roof === 0 && pointInside(middle, box(5, 0, 2, 2));
    });
    expect(overPart).toEqual([]);
  });

  it('a step cut straight across a face, from one side of the outline to another, keeps its wall', () => {
    const main = roofOf('main', box(0, 0, 12, 8), {
      material: SHED.material,
      shape: { is: 'shed', ...person },
    });
    const part = kindOf('end', 'separate_part', box(10, 0, 2, 8), { partOf: 'main' });
    const scene = sceneOf(main, part);
    const step = scene.walls.filter(
      (wall) =>
        wall.roof === 0 &&
        Math.abs(wall.from.east - 10) < 1e-6 &&
        Math.abs(wall.to.east - 10) < 1e-6,
    );
    expect(step.length).toBeGreaterThan(0);
  });

  it('an arm too narrow to keep walls inside its overhang keeps its end closed at the drip edge', () => {
    const arm = roofOf(
      'arm',
      [p(0, 0), p(8, 0), p(8, 8), p(4.8, 8), p(4.8, 14), p(4, 14), p(4, 8), p(0, 8)],
      { material: SHED.material },
    );
    const scene = sceneOf(arm);
    const atEnd = scene.walls.filter(
      (wall) => wall.roof === 0 && wall.from.north > 13.9 && wall.to.north > 13.9,
    );
    expect(atEnd.length).toBeGreaterThan(0);
  });
});

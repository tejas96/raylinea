import { describe, expect, it } from 'vitest';
import type { Roof } from '../../src/studio/document';
import type { GroundPoint } from '../../src/studio/ground';
import { roofCurvesOf } from '../../src/studio/roof-curves';
import { domeRoof } from '../../src/studio/roof-dome';
import { cornerNearest } from '../../src/studio/roof-edit';
import {
  cornersShownOf,
  roofCurveBent,
  roofMadeRound,
  roundRunOf,
} from '../../src/studio/roof-round';
import { roofSceneOf } from '../../src/studio/roof-scene-build';
import { roofStepAfter } from '../../src/studio/roof-step';
import { designOf, FACTS, p, roofOf } from './roof-meet-support';

/** A round side at its edges (the pencil plan's 4.4): what review found. */

const arc = (
  centre: GroundPoint,
  radius: number,
  fromDeg: number,
  sweepDeg: number,
  steps: number,
) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((fromDeg + (sweepDeg * i) / steps) * Math.PI) / 180;
    return p(centre.east + radius * Math.cos(angle), centre.north + radius * Math.sin(angle));
  });
const roundEnd = [p(0, 0), ...arc(p(10, 3), 3, -90, 180, 8), p(0, 6)];
const RUN = { from: 1, sides: 8 };
const IDLE = { kind: 'idle', roof: 0, picked: null, said: null } as const;

describe('which taps are offered Round', () => {
  // A wall 12 m long, bowed 9 cm: a curve of radius 200 m, turning a sixteenth of a radian in all.
  const R = 200;
  const bowed = [0, 2.4, 4.8, 7.2, 9.6, 12].map((east) =>
    p(east, -(Math.sqrt(R * R - (east - 6) ** 2) - Math.sqrt(R * R - 36))),
  );
  it.each([
    [
      'a D: every corner on the circle, its straight side the chord',
      arc(p(0, 0), 3, -90, 180, 8),
      { from: 0, sides: 8 },
    ],
    ['a straight wall tapped often, bowed a little', [...bowed, p(12, 6), p(0, 6)], null],
  ])('%s', (_name, corners, run) => {
    expect(roundRunOf(corners)).toEqual(run);
  });
});

describe('a round side made, then straight again', () => {
  const made = roofMadeRound(designOf(roofOf('r', roundEnd)), 0, RUN);

  it('Round on a full circle says so, with no handle to drag', () => {
    const ring = designOf(roofOf('c', arc(p(0, 0), 4, 0, 330, 11)));
    expect(roofStepAfter(IDLE, { kind: 'make_round', roof: 0 }, ring).state).toMatchObject({
      said: { kind: 'made_round', full: true },
    });
    expect(
      roofStepAfter(IDLE, { kind: 'make_round', roof: 0 }, designOf(roofOf('r', roundEnd))).state,
    ).toMatchObject({
      said: { kind: 'made_round', full: false },
    });
  });

  it('a corner inside the curve shows no dot, and is never the corner nearest a tap', () => {
    const roof = made.roofs[0] as Roof;
    const shown = cornersShownOf(roof);
    expect(shown).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      true,
      true,
    ]);
    expect(cornerNearest(roof.corners, p(13, 3), shown)).toBe(1);
    expect(cornerNearest(roof.corners, p(13, 3))).toBe(5);
  });

  it('pulled flat, the straight side keeps the wall the curve had off', () => {
    const walled = roofStepAfter(
      IDLE,
      { kind: 'side_wall', roof: 0, side: 5, wall: false, walled: 2 },
      made,
    ).commit;
    const flat = roofCurveBent(walled ?? made, 0, RUN, p(10.02, 3)).roofs[0] as Roof;
    expect(flat.corners).toHaveLength(4);
    expect(flat.sides?.[1]?.parapet).toBe(false);
    expect(flat.sides?.[0]?.parapet).toBe(undefined);
  });

  it('bent, a length typed on one of its sides holds no more: each side of it is traced', () => {
    const roof = made.roofs[0] as Roof;
    const typed = designOf({ ...roof, edges: roof.edges.map(() => 'typed' as const) });
    const bent = roofCurveBent(typed, 0, RUN, p(14, 3)).roofs[0] as Roof;
    expect(bent.edges).toEqual(['typed', ...Array(8).fill('traced'), 'typed', 'typed']);
  });
});

describe('a curve that is all the roof has', () => {
  const D = arc(p(0, 0), 3, -90, 180, 8);
  const dRun = { from: 0, sides: 8 };
  const madeD = roofMadeRound(designOf(roofOf('d', D)), 0, dRun);

  it('a D pulled onto its chord stays round at its flattest: a roof keeps three corners', () => {
    const flat = roofCurveBent(madeD, 0, dRun, p(0.01, 0)).roofs[0] as Roof;
    expect(flat.corners).toHaveLength(9);
    expect(roofCurvesOf(flat)).toEqual([dRun]);
  });

  it('a circle shows no dot at all: it has no ends', () => {
    const ring = roofMadeRound(designOf(roofOf('c', arc(p(0, 0), 4, 0, 330, 11))), 0, {
      from: 0,
      sides: 12,
    });
    expect(cornersShownOf(ring.roofs[0] as Roof).some(Boolean)).toBe(false);
  });
});

describe('round roofs in 3D at their edges', () => {
  it('a mansard on a round end: its lower and upper slopes there are two smooth faces, not one', () => {
    const made = roofMadeRound(designOf(roofOf('r', roundEnd)), 0, RUN).roofs[0] as Roof;
    const mansard: Roof = { ...made, shape: { is: 'mansard', setBy: 'person' } };
    const faces = roofSceneOf(designOf(mansard), FACTS).faces.filter(
      (face) => face.round !== undefined,
    );
    expect(new Set(faces.map((face) => face.round))).toEqual(new Set([0, 1]));
  });

  it('a dome on a U is refused: its middle stands outside it', () => {
    const u = [p(0, 0), p(12, 0), p(12, 12), p(8, 12), p(8, 4), p(4, 4), p(4, 12), p(0, 12)];
    expect(domeRoof(u, 30)).toBe(null);
  });

  // A 12 × 8 m roof whose south side bows out: each strip's face names that side.
  const bowed = [...arc(p(6, 20), 21, 253.4, 33.2, 8), p(12, 8), p(0, 8)];
  it.each(['shed', 'butterfly', 'sawtooth', 'monitor'] as const)(
    'a %s on a roof with a round side: its faces are not one round side',
    (is) => {
      const run = roundRunOf(bowed);
      const made =
        run === null
          ? designOf(roofOf('r', bowed))
          : roofMadeRound(designOf(roofOf('r', bowed)), 0, run);
      const roof: Roof = { ...(made.roofs[0] as Roof), shape: { is, setBy: 'person' } };
      expect(roofCurvesOf(roof)).toHaveLength(1);
      const faces = roofSceneOf(designOf(roof), FACTS).faces.filter((face) => face.roof === 0);
      expect(faces.every((face) => face.round === undefined)).toBe(true);
    },
  );
});

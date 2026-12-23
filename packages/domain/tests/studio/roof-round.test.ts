import { describe, expect, it } from 'vitest';
import type { Roof } from '../../src/studio/document';
import type { GroundPoint } from '../../src/studio/ground';
import { roofCurvesOf } from '../../src/studio/roof-curves';
import {
  curveViewOf,
  roofCurveBent,
  roofMadeRound,
  roundOfferOf,
  roundRunOf,
  sidesWith,
} from '../../src/studio/roof-round';
import { roofStepAfter } from '../../src/studio/roof-step';
import { roofNumberSet } from '../../src/studio/roof-values-set';
import { designOf, FACTS, p, roofOf } from './roof-meet-support';

/** A round side (the pencil plan's 4.4): offered, made, shown, bent, made straight. */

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
/** A 10 × 6 m roof whose east end is a half circle tapped in `steps`. */
const roundEnd = (steps: number) => [p(0, 0), ...arc(p(10, 3), 3, -90, 180, steps), p(0, 6)];
const circle = (taps: number) => arc(p(0, 0), 4, 0, 360, taps).slice(0, taps);

describe('the Round chip is offered for five taps or more on one circle', () => {
  it.each([
    ['a half-round end of 8 sides', roundEnd(8), { from: 1, sides: 8 }],
    ['a half-round end of 4 sides: five taps', roundEnd(4), { from: 1, sides: 4 }],
    ['a half-round end of 3 sides: four taps, too few', roundEnd(3), null],
    ['a full circle of 12 taps', circle(12), { from: 0, sides: 12 }],
    [
      'an 8-sided gazebo: it lies on a circle, so Round is offered — the person keeps corners',
      circle(8),
      { from: 0, sides: 8 },
    ],
    [
      'a rectangle: four corners on a circle are too few',
      [p(0, 0), p(10, 0), p(10, 6), p(0, 6)],
      null,
    ],
    ['an L', [p(0, 0), p(12, 0), p(12, 6), p(6, 6), p(6, 12), p(0, 12)], null],
  ])('%s', (_name, corners, run) => {
    expect(roundRunOf(corners)).toEqual(run);
  });

  it('taps 8 cm off the circle still count', () => {
    const shaken = roundEnd(8).map((point, i) =>
      i > 1 && i < 8 ? p(point.east + (i % 2 ? 0.08 : -0.08), point.north) : point,
    );
    expect(roundRunOf(shaken)).toEqual({ from: 1, sides: 8 });
  });

  it('a roof already round is offered nothing more', () => {
    const round: Roof = { ...roofOf('r', roundEnd(8)), curves: [{ from: 1, sides: 8 }] };
    expect(roundOfferOf(round)).toBe(null);
  });
});

describe('a round side made, shown and bent', () => {
  const made = roofMadeRound(designOf(roofOf('r', roundEnd(8))), 0, { from: 1, sides: 8 });
  const roof = made.roofs[0] as Roof;

  it('Round marks the run as one curve and keeps every corner', () => {
    expect(roofCurvesOf(roof)).toEqual([{ from: 1, sides: 8 }]);
    expect(roof.corners).toEqual(roundEnd(8));
  });

  it('shows one length along it, and its middle on the curve', () => {
    const view = curveViewOf(roof, { from: 1, sides: 8 });
    // Eight chords of a half circle of radius 3: 2·8·3·sin(π/16).
    expect(view.metres).toBeCloseTo(48 * Math.sin(Math.PI / 16), 9);
    expect(view.middle.east).toBeCloseTo(13, 9);
    expect(view.middle.north).toBeCloseTo(3, 9);
  });

  it('a circle shows its width across', () => {
    const ring = roofMadeRound(designOf(roofOf('c', circle(12))), 0, { from: 0, sides: 12 });
    const view = curveViewOf(ring.roofs[0] as Roof, { from: 0, sides: 12 });
    expect(view.full).toBe(true);
    expect(view.metres).toBeCloseTo(8, 6);
  });

  it.each([
    ['pulled out, more round', p(14, 3), 4],
    ['pushed in, less round', p(11.5, 3), 1.5],
  ])(
    'its handle %s: its middle stands that far off the chord, its corners on one arc',
    (_name, to, sagitta) => {
      const bent = roofCurveBent(made, 0, { from: 1, sides: 8 }, to).roofs[0] as Roof;
      const view = curveViewOf(bent, { from: 1, sides: 8 });
      expect(view.middle.east - 10).toBeCloseTo(sagitta, 1);
      expect(roundRunOf(bent.corners)).toEqual({ from: 1, sides: 8 });
      expect(roofCurvesOf(bent)).toEqual([{ from: 1, sides: 8 }]);
    },
  );

  it('pulled flat onto its chord, it is a straight side again: its corners between and its mark go', () => {
    const flat = roofCurveBent(made, 0, { from: 1, sides: 8 }, p(10.02, 3)).roofs[0] as Roof;
    expect(flat.corners).toEqual([p(0, 0), roundEnd(8)[1], roundEnd(8)[9], p(0, 6)]);
    expect(flat.curves).toBe(undefined);
  });

  it('its handle pulled flat while in hand: it stays round, its handle with it, and is straight once let go', () => {
    const idleState = { kind: 'idle', roof: 0, picked: null, said: null } as const;
    const grab = roofStepAfter(
      idleState,
      {
        kind: 'grab',
        grip: { kind: 'curve', roof: 0, curve: 0 },
        at: p(13, 3),
        system: 'metric',
        magnet: false,
      },
      made,
    ).state;
    const dragged = roofStepAfter(grab, { kind: 'drag', at: p(10.01, 3) }, made).state;
    const inHand = dragged.kind === 'dragging' ? dragged.drag.document.roofs[0] : undefined;
    expect(roofCurvesOf(inHand as Roof)).toEqual([{ from: 1, sides: 8 }]);
    const done = roofStepAfter(dragged, { kind: 'release' }, made);
    expect(done.commit?.roofs[0]?.corners).toHaveLength(4);
    expect(done.state).toMatchObject({
      kind: 'idle',
      said: { kind: 'round_bent', straight: true },
    });
  });

  it('one setback for the whole curve: set on one of its sides, every side of it takes it', () => {
    const set = roofNumberSet(made, { roof: 0, key: 'setback', side: 3 }, 1.2, FACTS);
    const sides = (set.roofs[0] as Roof).sides ?? [];
    expect(sides.map((side) => side.setbackM)).toEqual([
      undefined,
      1.2,
      1.2,
      1.2,
      1.2,
      1.2,
      1.2,
      1.2,
      1.2,
      undefined,
      undefined,
    ]);
  });

  it('one wall for the whole curve: switched on one of its sides, every side of it is', () => {
    const walled = roofStepAfter(
      { kind: 'idle', roof: 0, picked: null, said: null },
      { kind: 'side_wall', roof: 0, side: 5, wall: false, walled: 2 },
      made,
    ).commit;
    const sides = walled?.roofs[0]?.sides ?? [];
    expect(sides.map((side) => side.parapet)).toEqual([
      undefined,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      undefined,
      undefined,
    ]);
  });

  it('a side of the curve is one with all its sides; a straight side is alone', () => {
    expect(sidesWith(roof, 4)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(sidesWith(roof, 0)).toEqual([0]);
  });
});

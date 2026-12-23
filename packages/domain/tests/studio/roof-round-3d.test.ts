import { describe, expect, it } from 'vitest';
import type { Roof } from '../../src/studio/document';
import type { GroundPoint } from '../../src/studio/ground';
import { domeRoof } from '../../src/studio/roof-dome';
import { roofFormed } from '../../src/studio/roof-forms';
import { roofSceneOf } from '../../src/studio/roof-scene-build';
import { roofArea } from '../../src/studio/roof-shape';
import { designOf, FACTS, p, roofOf } from './roof-meet-support';

/** Round roofs in 3D (the pencil plan's part 5): a cone reads as one, and a dome. */

const circle = (taps: number, radius = 5) =>
  Array.from({ length: taps }, (_, i) => {
    const angle = (2 * Math.PI * i) / taps;
    return p(radius * Math.cos(angle), radius * Math.sin(angle));
  });
type Lifted = GroundPoint & { readonly up: number };
/** How far a face's fourth corner stands off the plane through its first three. */
function flatness(corners: readonly Lifted[]): number {
  const [a, b, c, d] = corners;
  if (a === undefined || b === undefined || c === undefined || d === undefined) return 0;
  const [ux, uy, uz] = [b.east - a.east, b.north - a.north, b.up - a.up];
  const [vx, vy, vz] = [c.east - a.east, c.north - a.north, c.up - a.up];
  const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const [wx, wy, wz] = [d.east - a.east, d.north - a.north, d.up - a.up];
  return Math.abs(nx * wx + ny * wy + nz * wz) / Math.hypot(nx, ny, nz);
}

describe('a cone: a round outline with the Hip tile', () => {
  const cone: Roof = {
    ...roofOf('cone', circle(16)),
    curves: [{ from: 0, sides: 16 }],
    shape: { is: 'hip', setBy: 'person' },
  };
  it('its thin faces are one round side, so the 3D view shades them as one', () => {
    const faces = roofSceneOf(designOf(cone), FACTS).faces.filter((face) => face.roof === 0);
    expect(faces.length).toBeGreaterThanOrEqual(16);
    expect(new Set(faces.map((face) => face.round))).toEqual(new Set([0]));
  });

  it('a round outline with no round mark keeps its faces apart, as before', () => {
    const plain = { ...cone, curves: undefined };
    const faces = roofSceneOf(designOf(plain), FACTS).faces.filter((face) => face.roof === 0);
    expect(faces.every((face) => face.round === undefined)).toBe(true);
  });
});

describe('a dome', () => {
  it('rises in rings from the outline, every face flat, covering the roof', () => {
    const corners = circle(16);
    const dome = domeRoof(corners, 30);
    const area = dome?.faces.reduce((sum, face) => sum + face.areaM2, 0) ?? 0;
    expect(area).toBeCloseTo(roofArea(corners), 6);
    for (const face of dome?.faces ?? []) expect(flatness(face.corners)).toBeLessThan(1e-9);
    // A cap whose edge leaves at 30°: its height is the base's radius by tan 15°.
    const radius = 5 * Math.cos(Math.PI / 16);
    expect(dome?.topM).toBeGreaterThan(radius * Math.tan(Math.PI / 12) * 0.95);
  });

  it('is the Dome tile, and reads as one smooth face in 3D', () => {
    expect(roofFormed(circle(16), { shape: 'dome', slopeDeg: 30 }).built).toBe('dome');
    const roof: Roof = { ...roofOf('dome', circle(16)), shape: { is: 'dome', setBy: 'person' } };
    const faces = roofSceneOf(designOf(roof), FACTS).faces.filter((face) => face.roof === 0);
    expect(new Set(faces.map((face) => face.round))).toEqual(new Set([0]));
  });
});

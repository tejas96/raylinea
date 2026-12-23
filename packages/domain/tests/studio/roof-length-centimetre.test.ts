import { describe, expect, it } from 'vitest';
import type { GroundPoint } from '../../src/studio/ground';
import { lengthSet } from '../../src/studio/roof-length';
import { roofToCentimetre } from '../../src/studio/roof-move';
import { edgeLengths } from '../../src/studio/roof-shape';
import { designOf, roofOf } from './roof-meet-support';

/**
 * A typed length reads as typed after a save and a load: the wire keeps each
 * corner to the centimetre, so the edit itself keeps them so, with the set edge true to the
 * centimetre at any turn.
 */
const turned = (deg: number, west: number, south: number): GroundPoint[] => {
  const a = (deg * Math.PI) / 180;
  const at = (x: number, y: number) => ({
    east: west + x * Math.cos(a) - y * Math.sin(a),
    north: south + x * Math.sin(a) + y * Math.cos(a),
  });
  return [at(0, 0), at(4.37, 0), at(4.37, 3.21), at(0, 3.21)];
};
const TURNS = Array.from({ length: 36 }, (_, i) => i * 5 + 0.7);
const cm = (metres: number) => Math.round(metres * 100);

describe('a typed length, saved and loaded, reads as typed', () => {
  it.each(TURNS)('the first length, sizing the picture, at %s°', (deg) => {
    const design = designOf(roofOf('a', turned(deg, 3.3, 2.1)));
    const set = lengthSet(design, 0, 0, 5, 'typed');
    if (set.kind !== 'done') throw new Error(set.refusal);
    const loaded = roofToCentimetre(set.document.roofs[0] as never);
    expect(set.document.roofs[0]?.corners).toEqual(loaded.corners);
    expect(cm(edgeLengths(loaded.corners)[0] ?? 0)).toBe(500);
  });

  it.each(TURNS)('a later length at %s°', (deg) => {
    const roof = roofOf('a', turned(deg, 3.3, 2.1), {
      edges: ['typed', 'traced', 'traced', 'traced'],
    });
    const set = lengthSet(designOf(roof), 0, 1, 3.7, 'typed');
    if (set.kind !== 'done') throw new Error(set.refusal);
    const loaded = roofToCentimetre(set.document.roofs[0] as never);
    expect(set.document.roofs[0]?.corners).toEqual(loaded.corners);
    expect(cm(edgeLengths(loaded.corners)[1] ?? 0)).toBe(370);
  });
});

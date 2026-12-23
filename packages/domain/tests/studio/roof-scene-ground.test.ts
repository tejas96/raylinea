import { describe, expect, it } from 'vitest';
import { roofSceneOf } from '../../src/studio/roof-scene-build';
import { box, designOf, FACTS, stairOn, TERRACE } from './roof-meet-support';

/** Each roof stands on its building's ground: what stands on it, with it. */
const STAIR = stairOn(box(0, 0, 3, 3));

describe('a roof stands on its building’s ground (G1)', () => {
  it('2 m up: the roof and what stands on it are 2 m up', () => {
    const flat = roofSceneOf(designOf(TERRACE, STAIR), FACTS);
    const up = roofSceneOf(designOf(TERRACE, STAIR), FACTS, undefined, [2, 2]);
    for (const index of [0, 1]) {
      expect(up.levels[index]?.topM).toBeCloseTo((flat.levels[index]?.topM ?? 0) + 2, 9);
      expect(up.levels[index]?.footM).toBeCloseTo((flat.levels[index]?.footM ?? 0) + 2, 9);
    }
  });
});

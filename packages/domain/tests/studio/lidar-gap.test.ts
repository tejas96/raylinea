import { describe, expect, it } from 'vitest';
import { type LidarGapFacts, lidarGapOf } from '../../src/studio/lidar-gap';

/**
 * A drawn roof's height against the scan (the LiDAR board, frame 11; L7): one rule for
 * Compare's pin and the roof's sheet. A tick where the app's own rule says it is not off; the gap
 * with its sign where it is; nothing to say where the read is unclear, the scan has no roof there,
 * the roof slopes, or the scan's reads are not in.
 */
const FACTS: LidarGapFacts = { flat: true, heightM: 6, scanM: 6, systemHeight: false };

describe('a roof’s gap to the scan', () => {
  it.each([
    ['level with the scan: the tick', {}, { kind: 'level' }],
    ['4 cm off: still level (the app’s 5 cm)', { scanM: 6.04 }, { kind: 'level' }],
    ['5 cm off: the gap, said to the 10 cm', { scanM: 5.95 }, { kind: 'gap', metres: 0.1 }],
    ['1.32 m off: 1.3', { scanM: 4.68 }, { kind: 'gap', metres: 1.3 }],
    ['drawn 1.5 m over the scan: +1.5', { scanM: 4.5 }, { kind: 'gap', metres: 1.5 }],
    ['drawn under the scan: its minus', { scanM: 6.5 }, { kind: 'gap', metres: -0.5 }],
    [
      'a height the system set from this read is the read’s own: never off',
      { scanM: 4.5, systemHeight: true },
      { kind: 'level' },
    ],
    ['the scan reads no roof, or reads it unclearly: nothing', { scanM: null }, null],
    ['a sloped roof: nothing', { flat: false, scanM: 4.5 }, null],
  ] as const)('%s', (_, more, gap) => {
    const got = lidarGapOf({ ...FACTS, ...more });
    if (gap !== null && gap.kind === 'gap' && got?.kind === 'gap') {
      expect(got.metres).toBeCloseTo(gap.metres, 9);
    } else {
      expect(got).toEqual(gap);
    }
  });
});

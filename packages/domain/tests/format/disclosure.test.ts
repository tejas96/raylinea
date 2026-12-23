import { describe, expect, it } from 'vitest';
import { basisLineOf, tierFitsBasis } from '../../src/format/disclosure';
import { PROVENANCE_TIERS } from '../../src/format/qualified';

/**
 * Which honesty line a document carries is read off two facts: whether a design
 * stands behind it, and how that design's roof was captured. The rule — a document with no design
 * holds only heuristic figures. LITERAL answers, so a reorder of the tier tuple cannot move them.
 */
describe('basisLineOf', () => {
  it.each([
    { roofTier: null },
    { roofTier: 'measured' },
    { roofTier: 'derived' },
    { roofTier: 'estimated' },
    { roofTier: 'assumed' },
  ] as const)(
    'a document without a design carries the indicative line, whatever survey exists',
    ({ roofTier }) => {
      expect(basisLineOf({ designed: false, roofTier })).toBe('indicative-basis');
    },
  );

  it.each([
    { roofTier: 'derived', line: 'remote-survey' },
    { roofTier: 'estimated', line: 'remote-survey' },
    { roofTier: 'assumed', line: 'remote-survey' },
    { roofTier: null, line: 'remote-survey' },
    { roofTier: 'measured', line: null },
  ] as const)(
    'a design on a roof not measured on site carries the remote-survey line',
    ({ roofTier, line }) => {
      expect(basisLineOf({ designed: true, roofTier })).toBe(line);
    },
  );
});

describe('tierFitsBasis', () => {
  it.each([
    { tier: 'measured', withoutDesign: false },
    { tier: 'derived', withoutDesign: false },
    { tier: 'estimated', withoutDesign: true },
    { tier: 'assumed', withoutDesign: true },
  ] as const)(
    'a document without a design takes only estimated or assumed figures',
    ({ tier, withoutDesign }) => {
      expect(tierFitsBasis({ designed: false, roofTier: null }, tier)).toBe(withoutDesign);
      expect(tierFitsBasis({ designed: false, roofTier: 'measured' }, tier)).toBe(withoutDesign);
    },
  );

  it.each(PROVENANCE_TIERS)('a document with a design takes every tier', (tier) => {
    expect(tierFitsBasis({ designed: true, roofTier: 'derived' }, tier)).toBe(true);
  });
});

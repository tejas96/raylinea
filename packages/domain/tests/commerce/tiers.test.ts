import { describe, expect, it } from 'vitest';
import { TIERS, tierBand } from '../../src/commerce/tiers';
import { collectionRoute } from '../../src/rails/ladder';
import { IN_PAYMENT_RAILS } from '../../src/rails/pack';

describe('tierBand — which band buys this tier', () => {
  it.each([
    { tier: 'starter', band: 'self_serve', rung: 'the entry rung, bought in the product' },
    { tier: 'growth', band: 'self_serve', rung: 'the default recommendation, still self-serve' },
    { tier: 'pro', band: 'self_serve', rung: 'the C&I rung — bigger, still bought not sold' },
    { tier: 'enterprise', band: 'enterprise', rung: 'the one rung sold, on an annual contract' },
  ] as const)('routes $tier to $band — $rung', ({ tier, band }) => {
    expect(tierBand(tier)).toBe(band);
  });

  it('sells exactly one tier, so every other rung stays buyable without a salesperson', () => {
    expect(TIERS.filter((tier) => tierBand(tier) === 'enterprise')).toEqual(['enterprise']);
  });

  it('gives every tier a collection route on both cycles — no rung is unsellable', () => {
    for (const tier of TIERS) {
      expect(collectionRoute(IN_PAYMENT_RAILS, tierBand(tier), 'monthly')).toBeDefined();
      expect(collectionRoute(IN_PAYMENT_RAILS, tierBand(tier), 'yearly')).toBeDefined();
    }
  });
});

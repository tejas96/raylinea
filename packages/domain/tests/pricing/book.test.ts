import { describe, expect, it } from 'vitest';
import { METERS } from '../../src/commerce/meters';
import { TIERS, type Tier } from '../../src/commerce/tiers';
import { IN_PACK } from '../../src/market/pack';
import type { MinorUnits } from '../../src/money/minor-units';
import {
  isSellable,
  listedPrice,
  tenMonthYearly,
  tierRow,
  trialCapacity,
} from '../../src/pricing/book';
import { IN_PRICE_BOOK } from '../../src/pricing/india';
import { PRICE_BOOK_PACK_SCHEMA } from '../../src/pricing/pack-schema';
import { withReleaseBeforeDetections } from '../../src/pricing/release-before';
import type { BillingCycle } from '../../src/rails/pack';

/** The rung's listed price. A `null` here is an authoring error in the book, never a case. */
function priced(tier: Tier, cycle: BillingCycle): MinorUnits {
  const price = listedPrice(IN_PRICE_BOOK, tier, cycle);
  if (price === null) throw new Error(`${tier} has no listed ${cycle} price`);
  return price;
}

describe('listedPrice — what a rung costs, or nothing to render', () => {
  it.each([
    { tier: 'starter', monthly: 199_900, yearly: 1_999_000 },
    { tier: 'growth', monthly: 399_900, yearly: 3_999_000 },
    { tier: 'pro', monthly: 999_900, yearly: 9_999_900 },
  ] as const)('prices $tier from the book and nowhere else', ({ tier, monthly, yearly }) => {
    expect(listedPrice(IN_PRICE_BOOK, tier, 'monthly')).toBe(monthly);
    expect(listedPrice(IN_PRICE_BOOK, tier, 'yearly')).toBe(yearly);
  });

  it('renders no price for a sales-assisted rung — an anchor is not a price', () => {
    expect(listedPrice(IN_PRICE_BOOK, 'enterprise', 'monthly')).toBeNull();
    expect(tierRow(IN_PRICE_BOOK, 'enterprise')?.price).toEqual({
      kind: 'anchored',
      from: 2_499_900,
      per: 'monthly',
      contract: 'yearly',
    });
  });

  it('renders nothing at all for a rung a market does not sell', () => {
    const noGrowth = { ...IN_PRICE_BOOK, tiers: { ...IN_PRICE_BOOK.tiers, growth: null } };
    expect(tierRow(noGrowth, 'growth')).toBeNull();
    expect(listedPrice(noGrowth, 'growth', 'yearly')).toBeNull();
  });
});

describe('the yearly cycle is sized at pay-ten-get-twelve, and the book row wins', () => {
  it.each(['starter', 'growth'] as const)('lands %s exactly on the ten-month sizing', (tier) => {
    expect(priced(tier, 'yearly')).toBe(tenMonthYearly(priced(tier, 'monthly')));
  });

  it('carries the source’s ₹9 deviation on Pro as-is — the formula sizes, the row prices', () => {
    const sized = tenMonthYearly(priced('pro', 'monthly'));
    expect(sized).toBe(9_999_000);
    expect(priced('pro', 'yearly')).toBe(9_999_900);
    expect(priced('pro', 'yearly') - sized).toBe(900);
  });
});

describe('isSellable — a draft rate is never launch-final', () => {
  it.each(['voice_minutes'] as const)('sells %s: its rate is verified', (meter) => {
    expect(isSellable(IN_PRICE_BOOK, meter)).toBe(true);
  });

  it.each(['marketing_sends', 'tracked_field_seats'] as const)(
    'refuses %s: draft pending the rate card',
    (meter) => {
      expect(isSellable(IN_PRICE_BOOK, meter)).toBe(false);
    },
  );

  it('sells storage, which has no rate to be draft — a ceiling never overruns', () => {
    expect(IN_PRICE_BOOK.overage.storage).toEqual({ kind: 'ceiling' });
    expect(isSellable(IN_PRICE_BOOK, 'storage')).toBe(true);
  });

  it('answers for every meter in the closed set — no meter is unpriced', () => {
    for (const meter of METERS) {
      expect(typeof isSellable(IN_PRICE_BOOK, meter)).toBe('boolean');
    }
  });
});

describe('the benchmark law — under the incumbents at equivalent capacity, always', () => {
  const reslink = IN_PRICE_BOOK.benchmarks.find((b) => b.competitor === 'Reslink India');

  it.each(reslink?.rungs ?? [])('prices under Reslink $label at $designCeilingKw kW', (rung) => {
    const ours = TIERS.filter(
      (tier) => tierRow(IN_PRICE_BOOK, tier)?.capacity.designCeilingKw === rung.designCeilingKw,
    );
    expect(ours).toHaveLength(1);
    const [rungWeMatch] = ours;
    if (rungWeMatch === undefined) throw new Error(`no tier serves ${rung.designCeilingKw} kW`);
    expect(priced(rungWeMatch, rung.cycle)).toBeLessThan(rung.price);
  });

  it('beats the benchmark’s published proposal count where it publishes one', () => {
    const pro = reslink?.rungs.find((rung) => rung.proposalsPerCycle !== null);
    expect(pro?.proposalsPerCycle).toBe(1_000);
    expect(tierRow(IN_PRICE_BOOK, 'pro')?.capacity.creationsPerCycle.proposals).toBe(1_500);
  });

  it('records a competitor that publishes no rungs, rather than omitting it', () => {
    const arka = IN_PRICE_BOOK.benchmarks.find((b) => b.competitor === 'ARKA');
    expect(arka?.rungs).toEqual([]);
    expect(arka?.source).not.toBe('');
  });

  it('carries provenance on every benchmark — an undated figure cannot go stale', () => {
    for (const benchmark of IN_PRICE_BOOK.benchmarks) {
      expect(benchmark.readOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(benchmark.source).not.toBe('');
    }
  });
});

describe('the meter set', () => {
  it('the meters are four, and no book prices a roof detection', () => {
    expect([...METERS].sort()).toEqual(
      ['marketing_sends', 'storage', 'tracked_field_seats', 'voice_minutes'].sort(),
    );
    // A stored revision written for the release before still carries detection entries; the book
    // read back from it prices none.
    const read = PRICE_BOOK_PACK_SCHEMA.parse(withReleaseBeforeDetections(IN_PRICE_BOOK));
    expect(JSON.stringify(read)).not.toContain('ai_roof_detections');
    expect(read).toEqual(PRICE_BOOK_PACK_SCHEMA.parse(IN_PRICE_BOOK));
  });
});

describe('the book is the pack’s price-book key', () => {
  it('is reached through the pack, never as a module constant', () => {
    expect(IN_PACK.priceBook).toBe(IN_PRICE_BOOK);
  });

  it('caps the trial only on what costs real money', () => {
    expect(IN_PRICE_BOOK.trialCaps.meterBundles.voice_minutes).toBe(15);
    expect(IN_PRICE_BOOK.trialCaps.storageGb).toBe(5);
  });
});

describe('trialCapacity — the whole product, bounded only by the book', () => {
  it('withholds no capability: the top tier’s ceiling and no creation count', () => {
    const trial = trialCapacity(IN_PRICE_BOOK);
    expect(trial.designCeilingKw).toBe(100_000);
    expect(trial.creationsPerCycle).toEqual({
      proposals: 'unlimited',
      active_projects: 'unlimited',
    });
  });

  it('is bounded by the book’s caps and by nothing else', () => {
    const trial = trialCapacity(IN_PRICE_BOOK);
    expect(trial.meterBundles).toEqual({
      voice_minutes: 15,
      marketing_sends: 0,
      tracked_field_seats: 0,
    });
    expect(trial.storageGb).toBe(5);
  });

  it.each([
    { sold: 'every tier', drop: [] as Tier[], ceiling: 100_000 },
    { sold: 'no enterprise', drop: ['enterprise'] as Tier[], ceiling: 5_000 },
    { sold: 'starter only', drop: ['growth', 'pro', 'enterprise'] as Tier[], ceiling: 50 },
    { sold: 'no tier', drop: [...TIERS], ceiling: 'unlimited' },
    { sold: 'a negotiated top ceiling', drop: [] as Tier[], ceiling: 5_000, customTop: true },
  ])('reaches the highest sold tier’s ceiling — $sold', ({ drop, ceiling, customTop }) => {
    const tiers = { ...IN_PRICE_BOOK.tiers };
    for (const tier of drop) tiers[tier] = null;
    const enterprise = tiers.enterprise;
    if (customTop === true && enterprise !== null) {
      tiers.enterprise = {
        ...enterprise,
        capacity: { ...enterprise.capacity, designCeilingKw: 'custom' },
      };
    }
    expect(trialCapacity({ ...IN_PRICE_BOOK, tiers }).designCeilingKw).toBe(ceiling);
  });

  it('re-reads the book rather than carrying a cap of its own', () => {
    const generousBook = {
      ...IN_PRICE_BOOK,
      trialCaps: { ...IN_PRICE_BOOK.trialCaps, storageGb: 500 },
    };
    expect(trialCapacity(generousBook).storageGb).toBe(500);
  });
});

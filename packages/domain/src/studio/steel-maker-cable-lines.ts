import { placeOn, type SteelTable, type V3 } from './steel-maker';
import {
  isSideways,
  type P2,
  type SteelBand,
  type SteelRowAsk,
  tierLowOf,
} from './steel-maker-input';

/**
 * Where a cable frame's lines stand: two a tier, evenly about its middle, at the panel's
 * own clamp points inside its clamp range; the lines of rows near in line spread apart, one in and one
 * out, so no two lines of one way stand nearer on the ground than the anchor maker's least spacing.
 * A row that cannot keep both, or a sideways row whose panel may not be clamped on its short side,
 * keeps the roof's next frame.
 */

/**
 * A band of a cable frame's row, on its side's table: its way along the roof, its lines (`s` up its
 * table, `o` across the way).
 */
export interface Laid {
  readonly ask: SteelRowAsk;
  readonly table: SteelTable;
  readonly band: SteelBand;
  readonly way: P2;
  readonly lines: { readonly s: number; readonly o: number }[];
  cannot: 'spacing' | 'short_side' | null;
}

/** Two lines nearer square than this are not parallel, so they never crowd each other. */
const PARALLEL_SIN = 0.02;

export const plan = (p: V3): P2 => [p[0], p[1]];
export const cross2 = (a: P2, b: P2) => a[0] * b[1] - a[1] * b[0];

/** How far apart two lines of near one way stand across it: the second's offset turned to the first's way. */
const apart = (way: P2, o: number, other: P2, q: number) =>
  Math.abs(o - (way[0] * other[0] + way[1] * other[1] < 0 ? -q : q));

const parallel = (a: Laid, b: Laid) => Math.abs(cross2(a.way, b.way)) < PARALLEL_SIN;

/** Each tier's middle up the table, and how far from it its two lines may stand by its clamp range. */
function tiersOf(band: SteelBand, share: number) {
  const clamp = band.clamp;
  if (clamp === null) return [];
  const up = band.size.upM;
  const half = up / 2;
  const near = Math.max(0, half - clamp.toM);
  const far = half - clamp.fromM;
  const start = Math.min(far, Math.max(near, half - up * share));
  return Array.from({ length: band.tiers }, (_, k) => ({
    mid: tierLowOf(band, k) + half,
    near,
    far,
    start,
  }));
}

/** A line's offset across its way, seen from above: lines of one way and one offset coincide. */
const offsetOf = (table: SteelTable, s: number, way: P2): number =>
  cross2(way, plan(placeOn(table, 0, s, 0)));

/** The way a table runs along the roof, seen from above, made one long. */
function wayOf(table: SteelTable): P2 {
  const len = Math.hypot(table.a[0], table.a[1]) || 1;
  return [table.a[0] / len, table.a[1] / len];
}

/** Every band of every side of the rows of a cable frame with a clamp range, each with no line yet. */
function rowsOf(asks: readonly SteelRowAsk[]): Laid[] {
  return asks.flatMap((ask) =>
    ask.sides.flatMap(({ table, bands }) =>
      bands.flatMap((band): Laid[] => {
        if (band.clamp === null) return [];
        const cannot = isSideways(band) && !band.clamp.shortSide ? 'short_side' : null;
        return [{ ask, table, band, way: wayOf(table), lines: [], cannot }];
      }),
    ),
  );
}

type Tier = ReturnType<typeof tiersOf>[number];
interface TierOf {
  readonly one: Laid;
  readonly tier: Tier;
  readonly o: number;
}

/**
 * A group of tiers near in line, their pairs spread so their lines stand the spacing apart on the
 * ground, and the gap between their middles too: up a tilted table the spacing is that much longer.
 */
function spread(group: readonly TierOf[], lead: TierOf, gap: number) {
  const offs = group.map(({ one, o }) => apart(lead.one.way, lead.o, one.way, o));
  const slack = Math.max(...offs) - Math.min(...offs);
  group.forEach(({ one, tier }, k) => {
    const upPlan = Math.hypot(one.table.u[0], one.table.u[1]) || 1;
    const step = (gap + slack) / upPlan;
    const d = tier.start + (k - (group.length - 1) / 2) * step;
    if (d < tier.near - 1e-9 || d > tier.far + 1e-9 || 2 * d < step - 1e-9) one.cannot = 'spacing';
    for (const s of [tier.mid - d, tier.mid + d])
      one.lines.push({ s, o: offsetOf(one.table, s, one.way) });
  });
}

/** Whether a row's lines crowd another holding row's of one way: nearer than the spacing. */
const crowds = (a: Laid, b: Laid, gap: number) =>
  a !== b &&
  b.cannot === null &&
  parallel(a, b) &&
  a.lines.some((p) => b.lines.some((q) => apart(a.way, p.o, b.way, q.o) < gap - 1e-6));

/** Each row's lines, spread so rows near in line keep the anchor spacing; rows that cannot are named. */
export function linesLaid(asks: readonly SteelRowAsk[], gap: number): Laid[] {
  const laid = rowsOf(asks);
  const tiers: TierOf[] = laid.flatMap((one) =>
    one.cannot === null
      ? tiersOf(one.band, one.ask.frame.clampShare.share).map((tier) => ({
          one,
          tier,
          o: offsetOf(one.table, tier.mid, one.way),
        }))
      : [],
  );
  const done = new Set<TierOf>();
  for (const lead of tiers) {
    if (done.has(lead)) continue;
    const group = tiers.filter(
      (other) =>
        !done.has(other) &&
        parallel(lead.one, other.one) &&
        apart(lead.one.way, lead.o, other.one.way, other.o) < gap,
    );
    for (const one of group) done.add(one);
    spread(group, lead, gap);
  }
  for (const a of laid) if (laid.some((b) => crowds(a, b, gap))) a.cannot ??= 'spacing';
  return laid;
}

import {
  type Line,
  type Place,
  placeOf,
  type SteelFootAt,
  type Support,
  standOf,
} from './steel-feet-stand';
import { barKg, spotKg } from './steel-list';
import { flat3, placeOn, type SteelMade, type SteelRowMade } from './steel-maker';
import {
  askFor,
  isSideways,
  pitchOf,
  type SteelBand,
  type SteelRowAsk,
  tierLowOf,
} from './steel-maker-input';

/**
 * What rests on each foot when nothing blows (`T-M05-005`): the panels from their datasheet, every bar
 * and small part, each by where it stands. A load is shared between the two lines on either side of
 * it along the row, and on each line between the two legs on either side of it up the table; a line
 * whose leg at one end a hand's beam carries sends that end's share to the legs at the beam's ends.
 * A table lying on its roof stands on its roof's own feet — hooks, roof feet, hangers, flashed feet,
 * seam clamps, brackets — or, with none, on its short rails: they make the lines the same way, along
 * the rails they hold. The feet of a table add up to its panels and its steel. Words on the screen say
 * "no wind counted": this is a weight, never a check.
 */

export type { SteelFootAt } from './steel-feet-stand';

export type SteelFootLoad = SteelFootAt & {
  readonly row: number;
  readonly kg: number;
};

export interface SteelTableLoad {
  readonly row: number;
  readonly panelsKg: number;
  /** Every bar and small part of the table, each at its own kilos. */
  readonly steelKg: number;
  /** What the feet carry together: the panels and the steel. */
  readonly feetKg: number;
  /** The whole load on each square metre the table covers, seen from above. */
  readonly kgM2: number;
  /** A panel with no weight in its datasheet: its kilos are left out, and the screen says so. */
  readonly panelKgKnown: boolean;
}

/**
 * A bar's weight is cut where it passes a line, each piece's on its middle — what a weight spread
 * evenly gives the lines either side — and laid up the table at points this far apart.
 */
const SAMPLE_M = 0.5;

/** A load at `t` up a line, shared by the two supports either side of it; past the last, all on it. */
function shared(supports: readonly Support[], t: number, kg: number) {
  const after = supports.findIndex((one) => one.t >= t);
  const [a, b] = [supports[after - 1], supports[after]];
  if (a !== undefined && b !== undefined && b.t > a.t) {
    const onB = (t - a.t) / (b.t - a.t);
    a.kg += kg * (1 - onB);
    b.kg += kg * onB;
    return;
  }
  const near = after < 0 ? supports.at(-1) : (a ?? b);
  if (near !== undefined) near.kg += kg;
}

function waysOf(ask: SteelRowAsk): Place | null {
  const first = ask.sides[0];
  if (first === undefined) return null;
  const [ce, cn, cz] = first.table.corner;
  const [ae, an, az] = first.table.a;
  const [ue, un] = flat3(first.table.u);
  return (e, n, z) => ({
    x: (e - ce) * ae + (n - cn) * an + (z - cz) * az,
    t: (e - ce) * ue + (n - cn) * un,
  });
}

/** A load at a place of the table, shared by the lines either side of it and the legs on each. */
function loadOf(lines: readonly Line[]) {
  return (x: number, t: number, kg: number) => {
    let [lo, hi] = [0, lines.length];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((lines[mid] as Line).x < x) lo = mid + 1;
      else hi = mid;
    }
    const [a, b] = [lines[lo - 1], lines[lo]];
    if (a !== undefined && b !== undefined && b.x > a.x) {
      const onB = (x - a.x) / (b.x - a.x);
      shared(a.supports, t, kg * (1 - onB));
      shared(b.supports, t, kg * onB);
    } else {
      const near = a ?? b;
      if (near !== undefined) shared(near.supports, t, kg);
    }
  };
}

/** The supports' loads handed on: a beam's to the legs at its two ends. */
function handedOn(lines: readonly Line[]) {
  for (const line of lines) {
    for (const one of line.supports) {
      if (one.onto === undefined) continue;
      const [a, b, onB] = one.onto;
      a.kg += one.kg * (1 - onB);
      b.kg += one.kg * onB;
      one.kg = 0;
    }
  }
}

type Load = (x: number, t: number, kg: number) => void;

/**
 * A panel's two clamp lines — the frame's clamp share of its long side in from each end, where the bars
 * under it take it — as places of its table, from its low-left corner `[x0, s0]`.
 */
function clampPlaces(band: SteelBand, share: number, x0: number, s0: number) {
  const { alongM, upM } = band.size;
  return [share, 1 - share].map((k) =>
    isSideways(band) ? [x0 + alongM * k, s0 + upM / 2] : [x0 + alongM / 2, s0 + upM * k],
  );
}

/** The panels of a table, each half its weight at each clamp line; their kilos and whether every one is known. */
function panelLoads(ask: SteelRowAsk, place: Place, load: Load) {
  let kg = 0;
  let known = true;
  const share = ask.frame.clampShare.share;
  for (const side of ask.sides) {
    for (const band of side.bands) {
      if (band.panelKg === null) known = false;
      const each = band.panelKg ?? 0;
      for (const cell of band.filled) {
        const [tier, p] = [Math.floor(cell / band.across), cell % band.across];
        const x0 = band.x + p * pitchOf(band);
        for (const [x, s] of clampPlaces(band, share, x0, tierLowOf(band, tier))) {
          const at = place(...placeOn(side.table, x as number, s as number, 0));
          load(at.x, at.t, each / 2);
        }
        kg += each;
      }
    }
  }
  return { kg, known };
}

/** One bar's weight from place `a` to place `b`. */
function barLoad(
  lines: readonly Line[],
  load: Load,
  ends: readonly [{ x: number; t: number }, { x: number; t: number }],
  kg: number,
) {
  const [a, b] = ends;
  const knots = [0];
  for (const line of lines) {
    const q = (line.x - a.x) / (b.x - a.x);
    if (q > 0 && q < 1) knots.push(q);
  }
  knots.sort((p, q) => p - q).push(1);
  const n = Math.max(1, Math.ceil(Math.abs(b.t - a.t) / SAMPLE_M));
  for (let j = 1; j < knots.length; j++) {
    const [q0, q1] = [knots[j - 1] as number, knots[j] as number];
    for (let k = 0; k < n; k++) {
      const q = q0 + ((q1 - q0) * (k + 0.5)) / n;
      load(a.x + (b.x - a.x) * q, a.t + (b.t - a.t) * q, (kg * (q1 - q0)) / n);
    }
  }
}

/** The steel of a table, each bar laid along its length and each small part at its place. */
function steelLoads(
  made: SteelMade,
  row: SteelRowMade,
  at: { readonly place: Place; readonly lines: readonly Line[] },
  load: Load,
) {
  const { place, lines } = at;
  let kg = 0;
  const { from, to } = made.bars;
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    const own = barKg(made, i);
    kg += own;
    // Its two ends as places of the table: the points between lie between them.
    if (own > 0) barLoad(lines, load, [placeOf(from, i, place), placeOf(to, i, place)], own);
  }
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    const own = spotKg(made, i);
    kg += own;
    if (own === 0) continue;
    const at = placeOf(made.spots.at, i, place);
    load(at.x, at.t, own);
  }
  return kg;
}

/** The panels' plan area of a table, seen from above. */
const planOf = (ask: SteelRowAsk) =>
  ask.sides.reduce((sum, side) => {
    const flatShare = Math.hypot(side.table.u[0], side.table.u[1]);
    const area = side.bands.reduce(
      (q, band) => q + band.filled.size * band.size.alongM * band.size.upM,
      0,
    );
    return sum + area * flatShare;
  }, 0);

/** The weight on each foot of one table; `null` for a table that stands on no foot. */
function tableFeet(made: SteelMade, ask: SteelRowAsk, row: SteelRowMade) {
  const ways = waysOf(ask);
  const stand = ways === null ? null : standOf(made, ask, row, ways);
  if (stand === null) return null;
  const { place, lines, feet } = stand;
  const load = loadOf(lines);
  const panels = panelLoads(ask, place, load);
  const steelKg = steelLoads(made, row, { place, lines }, load);
  handedOn(lines);
  const feetKg = feet.reduce((sum, one) => sum + one.leg.kg, 0);
  const table: SteelTableLoad = {
    row: row.index,
    panelsKg: panels.kg,
    steelKg,
    feetKg,
    kgM2: feetKg / Math.max(planOf(ask), 1e-6),
    panelKgKnown: panels.known,
  };
  return { feet: feet.map((one) => ({ ...one.at, kg: one.leg.kg })), table };
}

/** The weight on each foot of each table, and each table's sum both ways. */
export function steelFeetOf(
  made: SteelMade,
  asks: readonly SteelRowAsk[],
): { readonly feet: readonly SteelFootLoad[]; readonly tables: readonly SteelTableLoad[] } {
  const feet: SteelFootLoad[] = [];
  const tables: SteelTableLoad[] = [];
  for (const row of made.rows) {
    const ask = askFor(asks, row);
    const got = ask === undefined ? null : tableFeet(made, ask, row);
    if (got === null) continue;
    for (const foot of got.feet) feet.push({ ...foot, row: row.index });
    tables.push(got.table);
  }
  return { feet, tables };
}

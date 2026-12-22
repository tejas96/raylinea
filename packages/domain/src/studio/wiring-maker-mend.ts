import type { MakerBox } from './wiring-maker-box';
import { leastOn, type MakerRoof, type Piece, type Share, weighed } from './wiring-maker-pieces';

/**
 * A share of a roof made better, panel by panel (`T-M05-006`): some go from one inverter to another, or
 * two inverters change a piece. It stops when no change helps. What it wants, the most first: no panel
 * left out, no inverter above its largest panel kW, each inside its band, no very short string, few pieces.
 *
 * Its limit is counted, never timed, so a phone and a laptop find the same answer.
 */

/** How much it looks at before it stops; a look at a box with many inputs counts for more. */
const WORK_MAX = 800_000;
const ROUNDS_MAX = 60;
const WORK = { held: 3, look: 40 };
/**
 * What a box costs: for each panel left out, above its datasheet, outside its band or short of half a
 * string, for each building past its first, for each piece, and for each panel off its even part.
 */
const COST = {
  left: 1000,
  above: 300,
  building: 100,
  outside: 40,
  short: 4,
  piece: 2,
  uneven: 0.5,
  empty: 1e7,
};
/** A box that costs less than one panel outside its band is right. */
const RIGHT = COST.outside;
/** This many of the worst boxes are looked at in a round. */
const WORST = 4;
const HAIR = 1e-6;

const FEW = [1, 2, 3, 4, 6, 8];
const SOME = 24;
const NEAR = [-3, -2, -1, 0, 1, 2, 3];

const within = (counts: readonly number[], most: number): readonly number[] => [
  ...new Set(counts.filter((count) => count > 0 && count <= most)),
];
/** How many of `panels` panels a box may give away: each small number, all, or all but one string. */
const someOf = (panels: number, least: number) =>
  within(
    [...Array.from({ length: Math.min(panels, SOME) }, (_, i) => i + 1), panels, panels - least],
    panels,
  );
const fewOf = (panels: number, least: number) =>
  within([...FEW, least, panels, panels - least], panels);

/** A box's pieces with `by` panels of a group more, or less; `null` where it has not so many. */
function changed(
  pieces: readonly Piece[] | null,
  group: number,
  by: number,
): readonly Piece[] | null {
  if (pieces === null) return null;
  const has = pieces.find((piece) => piece.group === group);
  const panels = (has?.panels ?? 0) + by;
  if (panels < 0) return null;
  const next =
    has === undefined
      ? [...pieces, { group, panels }]
      : pieces.map((piece) => (piece === has ? { group, panels } : piece));
  return next.filter((piece) => piece.panels > 0).sort((a, b) => a.group - b.group);
}

/** How many looks a box is worth: every way to give its inputs away. */
const looksAt = ({ inputs }: MakerBox): number =>
  inputs.reduce((sum, { inputs: each }) => (sum * (each.length + 1) * (each.length + 2)) / 2, 1);

/** What a box costs with some pieces, and how much was looked at so far. */
function pricer(roof: MakerRoof) {
  const { groups, boxes } = roof;
  const total = groups.reduce((sum, { panels, weight }) => sum + panels * weight, 0);
  const kw = boxes.reduce((sum, { shareKw }) => sum + shareKw, 0);
  // Boxes that are the same cost the same: one list for each kind of box.
  const known = new Map<MakerBox, Map<string, number>>();
  const priceOf = (box: MakerBox, pieces: readonly Piece[]): number => {
    const fit = box.fit(
      pieces.map(({ group, panels }) => ({ sort: groups[group]?.sort ?? 0, panels })),
    );
    const left = fit.pieces.map((piece, i) => ({
      group: pieces[i]?.group ?? 0,
      panels: piece.left,
    }));
    const on = weighed(roof, pieces) - weighed(roof, left);
    if (on <= 0 && box.holds === 0) return COST.empty;
    return (
      fit.left * COST.left +
      Math.max(0, on - box.most) * COST.above +
      Math.max(0, box.band.from - on, on - box.band.to) * COST.outside +
      fit.short * COST.short +
      pieces.length * COST.piece +
      (new Set(pieces.map(({ group }) => groups[group]?.building)).size - 1) * COST.building +
      Math.abs(on - (total * box.shareKw) / kw) * COST.uneven
    );
  };
  const looked = { work: 0 };
  const price = (box: MakerBox, pieces: readonly Piece[]): number => {
    const list = known.get(box) ?? new Map<string, number>();
    known.set(box, list);
    const key = pieces.map(({ group, panels }) => `${group}.${panels}`).join();
    const held = list.get(key);
    if (held !== undefined) {
      looked.work += WORK.held;
      return held;
    }
    looked.work += WORK.look + pieces.length * looksAt(box);
    const cost = priceOf(box, pieces);
    list.set(key, cost);
    return cost;
  };
  return { price, looked };
}

/** Two boxes' pieces after a change. */
type Pair = readonly [readonly Piece[] | null, readonly Piece[] | null];

/** A box and what it has, while a change of it is looked at. */
interface Side {
  readonly box: MakerBox;
  readonly pieces: readonly Piece[];
}
type LeastOf = (box: MakerBox, group: number) => number;

/** Some panels of one side go to the other. */
function* given(from: Side, to: Side, least: LeastOf): Generator<Pair> {
  for (const { group, panels } of from.pieces) {
    for (const by of someOf(panels, least(from.box, group))) {
      yield [changed(from.pieces, group, -by), changed(to.pieces, group, by)];
    }
  }
}

/** A piece for a piece of another group, about as big. */
function* swapped(a: Side, b: Side, mine: Piece, theirs: Piece, least: LeastOf): Generator<Pair> {
  for (const by of fewOf(mine.panels, least(a.box, mine.group))) {
    for (const more of NEAR) {
      const back = by + more;
      if (back <= 0 || back > theirs.panels) continue;
      yield [
        changed(changed(a.pieces, mine.group, -by), theirs.group, back),
        changed(changed(b.pieces, mine.group, by), theirs.group, -back),
      ];
    }
  }
}

/** Every change between two boxes that is looked at: panels one way, panels back, or a piece for a piece. */
function* changesOf(a: Side, b: Side, least: LeastOf): Generator<Pair> {
  yield* given(a, b, least);
  for (const [theirs, mine] of given(b, a, least)) yield [mine, theirs];
  for (const mine of a.pieces) {
    for (const theirs of b.pieces) {
      if (mine.group !== theirs.group) yield* swapped(a, b, mine, theirs, least);
    }
  }
}

interface Change {
  readonly gain: number;
  readonly a: number;
  readonly b: number;
  readonly pieces: readonly [readonly Piece[], readonly Piece[]];
}

/** What a share costs, all its boxes together: the less, the better it starts. */
export function shareCost(roof: MakerRoof, share: Share): number {
  const { price } = pricer(roof);
  return roof.boxes.reduce((sum, box, u) => sum + price(box, share[u] ?? []), 0);
}

/** The best change of two boxes, from what they cost now; `null` where none makes them cheaper. */
function bestOf(
  changes: Iterable<Pair>,
  costOf: (one: readonly Piece[], other: readonly Piece[]) => number,
  was: number,
): Pick<Change, 'gain' | 'pieces'> | null {
  let best: Pick<Change, 'gain' | 'pieces'> | null = null;
  for (const [one, other] of changes) {
    if (one === null || other === null) continue;
    const gain = costOf(one, other) - was;
    if (gain < -HAIR && (best === null || gain < best.gain)) best = { gain, pieces: [one, other] };
  }
  return best;
}

export function mendedShare(roof: MakerRoof, share: Share): Share {
  const { price, looked } = pricer(roof);
  const least: LeastOf = (box, group) => leastOn(box, roof.groups[group]?.sort ?? 0);
  const at = roof.boxes.map((box, u) => {
    const pieces: readonly Piece[] = [...(share[u] ?? [])].sort((a, b) => a.group - b.group);
    return { box, pieces, cost: price(box, pieces) };
  });
  const bestWith = (one: (typeof at)[number], a: number): Change | null => {
    let best: Change | null = null;
    for (const [b, other] of at.entries()) {
      if (one === other || looked.work >= WORK_MAX) continue;
      const found = bestOf(
        changesOf(one, other, least),
        (x, y) => price(one.box, x) + price(other.box, y),
        one.cost + other.cost,
      );
      if (found !== null && (best === null || found.gain < best.gain)) best = { ...found, a, b };
    }
    return best;
  };
  for (let round = 0; round < ROUNDS_MAX && looked.work < WORK_MAX; round++) {
    const wrong = [...at.entries()]
      .filter(([, { cost }]) => cost >= RIGHT)
      .sort(([, one], [, other]) => other.cost - one.cost)
      .slice(0, WORST);
    let best: Change | null = null;
    for (const [u, one] of wrong) best ??= bestWith(one, u);
    if (best === null) break;
    for (const [u, pieces] of [
      [best.a, best.pieces[0]],
      [best.b, best.pieces[1]],
    ] as const) {
      const now = at[u];
      if (now !== undefined) at[u] = { box: now.box, pieces, cost: price(now.box, pieces) };
    }
  }
  return at.map(({ pieces }) => pieces);
}

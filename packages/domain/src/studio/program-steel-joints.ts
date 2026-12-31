import {
  type Bar,
  BRACES,
  barsOf,
  type Meets,
  meetsOf,
  ONE_M,
  type OnBar,
  spotOn,
  within,
} from './program-steel-meets';
import { besideOf } from './steel-holes-beside';
import {
  dot3,
  length3,
  minus3,
  placesIn,
  pointOf,
  type SteelMade,
  type SteelRowMade,
  type SteelSpotKind,
  spotKindOf,
  type V3,
} from './steel-maker';
import type { SteelBarKind } from './steel-parts';

/**
 * A table's steel as lines and joints, as an engineer's program has it: bars that lie on each other or side by side share
 * one joint, each at its own place beside it, and a bar runs through its joints piece by piece.
 */

export interface FrameJoint {
  readonly at: V3;
  /** What holds the steel to the roof or the ground stands here. */
  readonly foot: boolean;
}

/** A bar from one joint to the next. */
export interface FramePiece {
  readonly bar: number;
  /** By their places in the joints. */
  readonly start: number;
  readonly end: number;
  /** Where the bar itself starts and ends, on its middle line. */
  readonly from: V3;
  readonly to: V3;
}

export interface FrameLines {
  readonly joints: readonly FrameJoint[];
  readonly pieces: readonly FramePiece[];
}

/** What stays as it is where joints are made one: no part of a bar as long as this goes. */
const KEPT_M = 0.2;
/** A foot holds the bar as near to it as this. */
const FOOT_M = 0.35;
/** The bar that a joint lies on: the first of these that is there. */
const LEADS: readonly SteelBarKind[] = [
  ...(['post', 'leg', 'beam', 'rafter', 'base', 'roof_rail', 'under_rail'] as const),
  ...(['long', 'purlin', 'rail', 'short_rail', 'knee', 'brace', 'cross'] as const),
];
const FEET: ReadonlySet<SteelSpotKind> = new Set([
  ...(['plate', 'block', 'hook', 'bracket', 'seam_clamp'] as const),
  ...(['roof_foot', 'flashing', 'hanger', 'line_anchor', 'mat'] as const),
]);
const JOINS: ReadonlySet<SteelSpotKind> = new Set(['splice', 'sleeve']);

/** Some places that are one joint: on each of its bars, from the first of them to the last. */
type Joint = Map<number, { from: number; to: number }>;

/** Two joints as one; `null` where a part of a bar long enough to stay would go. */
function asOne(a: Joint, b: Joint, longOf: (bar: number) => number): Joint | null {
  const one: Joint = new Map(a);
  for (const [bar, { from, to }] of b) {
    const had = one.get(bar);
    const both = {
      from: Math.min(from, had?.from ?? from),
      to: Math.max(to, had?.to ?? to),
    };
    if (both.to - both.from > Math.min(KEPT_M, longOf(bar) / 2)) return null;
    one.set(bar, both);
  }
  return one;
}

/** The places as joints: those that are near each other on a bar are one, however many bars meet there. */
function jointsOf(meets: readonly Meets[], longOf: (bar: number) => number): readonly Joint[] {
  const joints = meets.map(
    (meet): Joint => new Map(meet.map(({ bar, along }) => [bar, { from: along, to: along }])),
  );
  const leads = joints.map((_, i) => i);
  const leadOf = (i: number): number => {
    let at = i;
    while (leads[at] !== at) at = leads[at] as number;
    return at;
  };
  const onBars = new Map<number, { joint: number; along: number }[]>();
  meets.forEach((meet, joint) => {
    for (const { bar, along } of meet) {
      const on = onBars.get(bar) ?? [];
      on.push({ joint, along });
      onBars.set(bar, on);
    }
  });
  for (const on of onBars.values()) {
    on.sort((a, b) => a.along - b.along);
    on.slice(1).forEach((next, i) => {
      const last = on[i] as { joint: number; along: number };
      const [a, b] = [leadOf(last.joint), leadOf(next.joint)];
      if (a === b || next.along - last.along > ONE_M) return;
      const one = asOne(joints[a] as Joint, joints[b] as Joint, longOf);
      if (one === null) return;
      joints[a] = one;
      leads[b] = a;
    });
  }
  return joints.filter((_, i) => leads[i] === i);
}

/** The pieces of one bar, and the joints that its free ends need. */
function piecesOf(
  bar: Bar,
  on: readonly { readonly joint: number; readonly along: number }[],
  free: (at: V3) => number,
): readonly FramePiece[] {
  const stops = [...on].sort((a, b) => a.along - b.along);
  const [first, last] = [stops[0], stops.at(-1)];
  if (first === undefined || first.along > ONE_M)
    stops.unshift({ joint: free(bar.from), along: 0 });
  else stops[0] = { ...first, along: 0 };
  // A short bar with one joint has its other end free.
  if (last === undefined || stops.length === 1 || last.along < bar.long - ONE_M)
    stops.push({ joint: free(bar.to), along: bar.long });
  else stops[stops.length - 1] = { ...last, along: bar.long };
  return stops.slice(1).map((next, i) => {
    const start = stops[i] as { joint: number; along: number };
    return {
      ...{ bar: bar.i, start: start.joint, end: next.joint },
      ...{ from: spotOn(bar, start.along), to: spotOn(bar, next.along) },
    };
  });
}

/** One frame: the table that has the posts first, and every table that stands on them. */
export function frameLinesOf(made: SteelMade, rows: readonly SteelRowMade[]): FrameLines {
  const { spots } = made;
  const bars = barsOf(
    made,
    rows.flatMap((row) => placesIn(row.bars)),
  );
  const byPlace = new Map(bars.map((bar) => [bar.i, bar]));
  const longOf = (bar: number) => byPlace.get(bar)?.long ?? 0;
  const own = rows.flatMap((row) => placesIn(row.spots));
  const placesOf = (kinds: ReadonlySet<SteelSpotKind>) =>
    own.flatMap((i) => {
      const kind = spotKindOf(spots.kind[i] as number);
      return kind !== null && kinds.has(kind) ? [pointOf(spots.at, i)] : [];
    });
  const near = besideOf(bars.map(({ i, from, to }) => ({ i, ends: [from, to] })));
  const held = placesOf(FEET).flatMap((at): OnBar[] => {
    const [best] = near([at, at])
      .flatMap((i) => {
        const bar = byPlace.get(i);
        if (bar === undefined || BRACES.has(bar.kind)) return [];
        const along = within(dot3(minus3(at, bar.from), bar.way), bar.long);
        return [{ bar: i, along, off: length3(minus3(spotOn(bar, along), at)) }];
      })
      .sort((a, b) => a.off - b.off);
    return best !== undefined && best.off < FOOT_M ? [{ bar: best.bar, along: best.along }] : [];
  });
  const joints = jointsOf([...meetsOf(bars, placesOf(JOINS)), ...held.map((on) => [on])], longOf);
  const isFoot = (joint: Joint) =>
    held.some(({ bar, along }) => {
      const on = joint.get(bar);
      return on !== undefined && on.from <= along && along <= on.to;
    });
  const rankOf = (bar: number) => {
    const rank = LEADS.indexOf(byPlace.get(bar)?.kind ?? 'rod');
    return rank < 0 ? LEADS.length : rank;
  };
  const all: FrameJoint[] = joints.map((joint) => {
    const [lead = 0] = [...joint.keys()].sort((a, b) => rankOf(a) - rankOf(b) || a - b);
    const { from, to } = joint.get(lead) ?? { from: 0, to: 0 };
    return { at: spotOn(byPlace.get(lead) as Bar, (from + to) / 2), foot: isFoot(joint) };
  });
  const onBars = new Map<number, { joint: number; along: number }[]>();
  joints.forEach((joint, at) => {
    for (const [bar, { from, to }] of joint)
      onBars.set(bar, [...(onBars.get(bar) ?? []), { joint: at, along: (from + to) / 2 }]);
  });
  const free = (at: V3) => all.push({ at, foot: false }) - 1;
  const pieces = bars.flatMap((bar) => piecesOf(bar, onBars.get(bar.i) ?? [], free));
  return { joints: all, pieces };
}

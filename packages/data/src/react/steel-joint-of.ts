import {
  concreteKgOf,
  MM_PER_M,
  type SteelPick,
  steelSectionBeside,
  steelSectionName,
} from '@raylinea/domain';
import {
  barCodeOf,
  barKindOf,
  barSizeKey,
  dot3,
  length3,
  minus3,
  placeKeyOf,
  plus3,
  pointOf,
  raised3,
  type SteelAnswer,
  type SteelMade,
  type SteelRowMade,
  spotCodeOf,
  spotKindOf,
  times3,
  type V3,
} from '@raylinea/domain/studio-kernel';
import { blockOf, legsOf, type MarkedLeg } from './steel-legs-of';
import { steelPartAt, steelPickOfBar, steelPickOfSpot } from './steel-pick';
import type { SteelPartView, SteelSizeMark } from './steel-sizes-view';

/**
 * Very close to a leg, its joint names its parts: the leg's section, the
 * rafter's and the purlin's, the block and its own weight, the bolts at the top and a clamp near it.
 * And the picked part as its foot names it. Section and bolt names are never translated.
 */

const RAFTER = barCodeOf('rafter');
const PURLIN = barCodeOf('purlin');
const BOLT = spotCodeOf('bolt');
const CLAMP = spotCodeOf('mid');
/** Where on the leg its name hangs, from its base. */
const LEG_NAME_AT = 0.55;
/** A clamp farther than this from the joint is another joint's. */
export const CLAMP_NEAR_M = 2;

const boltName = (d: number): string => `M${d}`;

/** A bar's section, by name; `null` for a bar with none. */
export function sectionOf(made: SteelMade, i: number): string | null {
  const size = made.sizes[barSizeKey(made.bars, i)];
  return size === undefined ? null : steelSectionName(size);
}

/** A bar's section as it stands beside the part's own name; `null` for a bar with none. */
export function sectionBeside(made: SteelMade, i: number): string | null {
  const size = made.sizes[barSizeKey(made.bars, i)];
  return size === undefined ? null : steelSectionBeside(size);
}

/** The point of a bar nearest to a point. */
export function nearestOn(made: SteelMade, i: number, to: V3): V3 {
  const a = pointOf(made.bars.from, i);
  const run = minus3(pointOf(made.bars.to, i), a);
  const long = dot3(run, run);
  const t = long === 0 ? 0 : Math.max(0, Math.min(1, dot3(minus3(to, a), run) / long));
  return plus3(a, times3(run, t));
}

/** The bar of a kind in a table nearest to a point, with the point on it; `null` with none. */
function nearestBar(
  made: SteelMade,
  range: readonly [number, number],
  kind: number,
  to: V3,
  line?: number,
) {
  let best: { readonly i: number; readonly at: V3; readonly far: number } | null = null;
  for (let i = range[0]; i < range[1]; i++) {
    if (made.bars.kind[i] !== kind || (line !== undefined && made.bars.line[i] !== line)) continue;
    const at = nearestOn(made, i, to);
    const far = length3(minus3(at, to));
    if (best === null || far < best.far) best = { i, at, far };
  }
  return best;
}

/** A leg's joint as its names read it: its table and the leg. */
interface Joint {
  readonly made: SteelMade;
  readonly table: number;
  readonly row: SteelRowMade;
  readonly leg: MarkedLeg;
}

/** A bar named by its part and section, at a point; `null` for a bar with none. */
function barName(joint: Joint, id: string, i: number, at: V3): SteelSizeMark | null {
  const { made, table } = joint;
  const part = barKindOf(made.bars.kind[i] as number);
  const section = sectionBeside(made, i);
  if (part === null || section === null) return null;
  const said = { kind: 'part', part, section } as const;
  return { id, kind: 'name', table, a: at, said, opens: { pick: steelPickOfBar(made, i) } };
}

/** The leg's own section, the rafter on its line and the purlin nearest its top. */
function barNames({ made, row, leg, table }: Joint, id: string): SteelSizeMark[] {
  const joint = { made, row, leg, table };
  const rafter = nearestBar(made, row.bars, RAFTER, leg.top, leg.line);
  const purlin = nearestBar(made, row.bars, PURLIN, leg.top);
  return [
    barName(joint, id, leg.bar, plus3(leg.base, times3(minus3(leg.top, leg.base), LEG_NAME_AT))),
    rafter === null ? null : barName(joint, `${id}r`, rafter.i, rafter.at),
    purlin === null ? null : barName(joint, `${id}p`, purlin.i, purlin.at),
  ].filter((mark) => mark !== null);
}

/** The block under the leg, its size and its own weight. */
function blockName({ made, row, leg, table }: Joint, id: string): SteelSizeMark | null {
  const block = blockOf(made, row, leg);
  const foot = block === null ? undefined : made.feet[made.spots.key[block] as number];
  if (block === null || foot === undefined) return null;
  const long = made.spots.long[block] as number;
  const mm = [
    long > 0 ? Math.round(long * MM_PER_M) : foot.sizeMm[0],
    foot.sizeMm[1],
    foot.sizeMm[2],
  ] as const;
  const kg = concreteKgOf((mm[0] * mm[1] * mm[2]) / MM_PER_M ** 3);
  const at = raised3(pointOf(made.spots.at, block), foot.sizeMm[2] / MM_PER_M / 2);
  return {
    id,
    kind: 'name',
    table,
    a: at,
    said: { kind: 'block', mm, kg },
    opens: { pick: steelPickOfSpot(made, block) },
  };
}

/**
 * The bolts at the leg's top, as one — through the leg and through the rafter, its cleat plate between
 * — and the clamp nearest it.
 */
function smallNames({ made, row, leg, table }: Joint, id: string): SteelSizeMark[] {
  let bolts: number | null = null;
  let count = 0;
  let clamp: { readonly i: number; readonly far: number } | null = null;
  const place = placeKeyOf(made.bars, leg.bar);
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    const kind = made.spots.kind[i];
    const mine = placeKeyOf(made.spots, i) === place;
    if (kind === BOLT && mine) {
      bolts ??= i;
      count += 1;
    }
    const far = length3(minus3(pointOf(made.spots.at, i), leg.top));
    if (kind === CLAMP && far < CLAMP_NEAR_M && (clamp === null || far < clamp.far))
      clamp = { i, far };
  }
  const marks: SteelSizeMark[] = [];
  const bolt = bolts === null ? undefined : made.bolts[made.spots.bolt[bolts] as number];
  if (bolts !== null && bolt !== undefined) {
    const said = { kind: 'bolts', count, bolt: boltName(bolt.d) } as const;
    marks.push({
      id: `${id}t`,
      kind: 'name',
      table,
      a: pointOf(made.spots.at, bolts),
      said,
      opens: { pick: steelPickOfSpot(made, bolts) },
    });
  }
  const held = clamp === null ? undefined : made.bolts[made.spots.bolt[clamp.i] as number];
  if (clamp !== null && held !== undefined) {
    const said = { kind: 'clamp', bolt: boltName(held.d) } as const;
    marks.push({
      id: `${id}c`,
      kind: 'name',
      table,
      a: pointOf(made.spots.at, clamp.i),
      said,
      opens: { pick: steelPickOfSpot(made, clamp.i) },
    });
  }
  return marks;
}

/** The names at a leg's joint. */
export function jointMarksOf(answer: SteelAnswer, bar: number): SteelSizeMark[] {
  const { made } = answer;
  const table = made.bars.row[bar] as number;
  const row = made.rows[table];
  const leg = row === undefined ? undefined : legsOf(made, row).find((one) => one.bar === bar);
  if (row === undefined || leg === undefined) return [];
  const joint = { made, table, row, leg };
  const id = `n${bar}`;
  const block = blockName(joint, `${id}b`);
  return [...barNames(joint, id), ...(block === null ? [] : [block]), ...smallNames(joint, id)];
}

/** The picked part as its foot names it, with its place in the lists; `null` where it is gone. */
export function steelPartOf(made: SteelMade, pick: SteelPick): SteelPartView | null {
  const at = steelPartAt(made, pick);
  if (at === null) return null;
  if (pick.part === 'spot') {
    const spot = spotKindOf(made.spots.kind[at] as number);
    return {
      pick,
      part: null,
      spot,
      end: pick.end,
      section: null,
      size: null,
      lengthM: null,
      bars: [],
      spots: [at],
    };
  }
  return {
    pick,
    part: barKindOf(made.bars.kind[at] as number),
    spot: null,
    end: pick.end,
    section: sectionOf(made, at),
    size: made.sizes[barSizeKey(made.bars, at)] ?? null,
    lengthM: made.bars.long[at] as number,
    bars: [at],
    spots: [],
  };
}

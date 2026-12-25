import {
  barKindOf,
  dot3,
  flat3,
  LYING_RAILS,
  minus3,
  plus3,
  pointOf,
  type SteelAnswer,
  type SteelMade,
  type SteelRowMade,
  tableHoldsOf,
  times3,
  type V3,
} from '@raylinea/domain/studio-kernel';
import { sectionBeside } from './steel-joint-of';
import { steelPickOfBar } from './steel-pick';
import type { SteelSizeMark } from './steel-sizes-view';

/**
 * The sizes of a table that lies on its roof: from far, its rails and how far apart their supports
 * stand, or a rail-less one's brackets; closer, each rail's section and length and the way from one
 * support to the next. Its supports are the roof feet the weights are worked out on, so a spacing said
 * here is one the steel has.
 */

/** A foot this near a rail's own line, seen from above, holds that rail. */
const ON_RAIL_M = 0.06;
/** Two supports nearer than this are one place: two screws of one foot. */
const ONE_PLACE_M = 0.02;
const CM = 100;

const level = ([east, north]: V3): V3 => [east, north, 0];

/** The length most of these are, to the cm; `null` with none. */
export function mostOf(lengths: readonly number[]): number | null {
  const counts = new Map<number, number>();
  for (const m of lengths) {
    const cm = Math.round(m * CM);
    counts.set(cm, (counts.get(cm) ?? 0) + 1);
  }
  const [best] = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  return best === undefined ? null : best[0] / CM;
}

/** A rail with the places it stands on, in order along it. */
interface HeldRail {
  readonly bar: number;
  readonly from: V3;
  readonly to: V3;
  readonly on: readonly V3[];
}

/** The rails of a table, each with the feet under it. */
function railsHeld({ made, feet }: Pick<SteelAnswer, 'made' | 'feet'>, t: number): HeldRail[] {
  const row = made.rows[t];
  if (row === undefined) return [];
  const spots = feet.flatMap(({ row: own, spot }) =>
    own === t && spot !== null ? [pointOf(made.spots.at, spot)] : [],
  );
  const rails: HeldRail[] = [];
  for (let bar = row.bars[0]; bar < row.bars[1]; bar++) {
    if (!LYING_RAILS.has(made.bars.kind[bar] as number)) continue;
    const [from, to] = [pointOf(made.bars.from, bar), pointOf(made.bars.to, bar)];
    const way = flat3(minus3(to, from));
    const alongOf = (point: V3) => dot3(level(minus3(point, from)), way);
    const long = alongOf(to);
    const on = spots
      .flatMap((point) => {
        const along = alongOf(point);
        const off = minus3(level(minus3(point, from)), times3(way, along));
        const under = along > -ON_RAIL_M && along < long + ON_RAIL_M;
        return under && Math.hypot(off[0], off[1]) < ON_RAIL_M ? [{ point, along }] : [];
      })
      .sort((a, b) => a.along - b.along)
      .filter(({ along }, i, all) => along - (all[i - 1]?.along ?? -Infinity) > ONE_PLACE_M);
    rails.push({ bar, from, to, on: on.map(({ point }) => point) });
  }
  return rails;
}

const apartM = (a: V3, b: V3) => Math.hypot(...minus3(a, b));

/** The middle of a table's rails, or of its small parts where it has none. */
function middleOf(made: SteelMade, row: SteelRowMade, rails: readonly HeldRail[]): V3 | null {
  const points = rails.flatMap(({ from, to }) => [from, to]);
  if (points.length === 0)
    for (let i = row.spots[0]; i < row.spots[1]; i++) points.push(pointOf(made.spots.at, i));
  if (points.length === 0) return null;
  const sum = points.reduce((total, point) => plus3(total, point), [0, 0, 0] as V3);
  return times3(sum, 1 / points.length);
}

/** The marks of one table that stands on its roof's own feet; none for a table on legs. */
export function roofTableMarks(answer: SteelAnswer, t: number): SteelSizeMark[] {
  const { made } = answer;
  const row = made.rows[t];
  if (row === undefined || row.legs > 0) return [];
  const { rails: count, brackets, seamClamps } = tableHoldsOf(made, row);
  const rails = railsHeld(answer, t);
  const a = middleOf(made, row, rails);
  if (a === null || count + brackets + seamClamps === 0) return [];
  const steps = rails.map(({ on }) => on.slice(1).map((point, i) => apartM(on[i] as V3, point)));
  const [first] = rails;
  const said =
    count > 0
      ? ({ kind: 'rails', rails: count, apartM: mostOf(steps.flat()) } as const)
      : brackets > 0
        ? ({ kind: 'brackets', brackets } as const)
        : ({ kind: 'seam_clamps', clamps: seamClamps } as const);
  const opens = first === undefined ? null : { pick: steelPickOfBar(made, first.bar) };
  const marks: SteelSizeMark[] = [{ id: `r${t}`, kind: 'row', table: t, a, said, opens }];
  rails.forEach(({ bar, from, to, on }, i) => {
    const part = barKindOf(made.bars.kind[bar] as number);
    const section = sectionBeside(made, bar);
    const pick = { pick: steelPickOfBar(made, bar) };
    if (part !== null && section !== null)
      marks.push({
        id: `h${bar}`,
        kind: 'rail',
        table: t,
        a: from,
        b: to,
        said: { kind: 'rail', part, section, m: made.bars.long[bar] as number },
        // Rails of one length are one mark that counts them.
        group: `h${t}|${part}`,
        opens: pick,
      });
    on.slice(1).forEach((point, k) => {
      const before = on[k] as V3;
      marks.push({
        id: `s${bar}.${k}`,
        kind: 'span',
        table: t,
        a: before,
        b: point,
        said: { kind: 'length', m: steps[i]?.[k] ?? 0 },
        group: `s${t}`,
        opens: pick,
      });
    });
  });
  return marks;
}

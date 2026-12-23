import { joinSpots } from './steel-maker-joins';

/**
 * *Delete* on a long bar's join: the join goes where the pieces on either side
 * make one no longer than a bar; else it moves to the nearest other place a bar joins — a fifth of a
 * bay from a leg, as the maker joins it — that keeps both pieces whole; with none, it stays, because
 * a bar is only so long. Places are metres along the row, as its leg lines are.
 */
export type JoinDrop = { readonly kind: 'gone' } | { readonly kind: 'moved'; readonly at: number };

const SAME_M = 1e-3;

/**
 * What *Delete* does to the join `index` of a bar from `from` to `to` joined at `joins` (in order);
 * `null`: it stays.
 */
export function joinDropOf(
  lines: readonly number[],
  joins: readonly number[],
  index: number,
  run: { readonly from: number; readonly to: number },
  barM: number,
  least: number,
): JoinDrop | null {
  const here = joins[index];
  if (here === undefined) return null;
  const before = joins[index - 1] ?? run.from;
  const after = joins[index + 1] ?? run.to;
  if (after - before <= barM + SAME_M) return { kind: 'gone' };
  const whole = (q: number) =>
    q - before >= least && after - q >= least && q - before <= barM && after - q <= barM;
  const [nearest] = joinSpots(lines, [])
    .map((spot) => spot.q)
    .filter((q) => Math.abs(q - here) > SAME_M && whole(q))
    .sort((p, q) => Math.abs(p - here) - Math.abs(q - here));
  return nearest === undefined ? null : { kind: 'moved', at: nearest };
}

import { type MarkAsk, type MarkPlaced, marksPlacedOf, type ScreenBox } from '@raylinea/domain';
import { STEEL_MARKS_MOST } from './steel-marks-laid';

/**
 * Where the leg plan's figures stand on the screen: laid by the studio's one placing
 * rule (`marks-placed.ts`) as the sizes on the steel are — the corner first, then the tape lengths, the
 * start block, the leg numbers last; none on another or on a bar, at most 9 on a phone and 18 on a
 * laptop. A figure with no free place has no box, and stays hidden; one laid beside its point, away
 * from it, says so (`far`), and the screen draws its thin line to `from`.
 */
export function steelPlanLaid(
  asks: readonly MarkAsk[],
  screen: {
    readonly w: number;
    readonly h: number;
    /** The bars over the map: no figure stands under one. */
    readonly keep: readonly ScreenBox[];
    readonly phone: boolean;
  },
): ReadonlyMap<string, MarkPlaced> {
  const most = screen.phone ? STEEL_MARKS_MOST.phone : STEEL_MARKS_MOST.laptop;
  const { out } = marksPlacedOf(asks, { w: screen.w, h: screen.h, keep: screen.keep, most });
  return new Map(out.map((one) => [one.id, one]));
}

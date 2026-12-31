import { linesOf } from './drawing-size-lines';
import type { SteelBox, SteelBoxOf } from './drawing-steel-boxes';
import { layerOf } from './drawing-steel-looks';
import type { Across } from './drawing-view';
import { SMALL_FEET } from './steel-faults-feet';
import type { V3 } from './steel-maker';

/** The parts of a table: what its steel is made of, and what it stands on its floor with. */

/** One part of a table's steel, in the size it comes in, and how many there are. */
export interface SteelMember {
  readonly of: SteelBoxOf;
  readonly size: SteelBox['size'];
  readonly many: number;
}

/** Some boxes as a list of parts, from the floor up. */
export function membersOf(boxes: readonly SteelBox[]): readonly SteelMember[] {
  const members = new Map<string, SteelMember>();
  for (const { of, size } of boxes) {
    if (of === 'panel') continue;
    const key = memberKey({ of, size });
    members.set(key, { of, size, many: (members.get(key)?.many ?? 0) + 1 });
  }
  return [...members.values()].sort((a, b) => layerOf(a) - layerOf(b));
}

export const memberKey = ({ of, size }: Pick<SteelBox, 'of' | 'size'>): string =>
  `${of} ${size === null || typeof size === 'string' ? size : size.join(' ')}`;

const middleOf = (corners: readonly V3[]): Across => ({
  right: corners.reduce((sum, [right]) => sum + right, 0) / corners.length,
  up: corners.reduce((sum, [, deep]) => sum + deep, 0) / corners.length,
});

/** What holds a rail to a roof, by its own place there. */
export const isHolder = ({ of }: SteelBox): boolean =>
  (SMALL_FEET as ReadonlySet<SteelBox['of']>).has(of);

/** What a table stands on its floor with: its legs, else what holds it to a roof, else the rails that lie there. */
export function standsOf(boxes: readonly SteelBox[]): readonly SteelBox[] {
  const of = (...kinds: readonly SteelBox['of'][]) => boxes.filter((box) => kinds.includes(box.of));
  const ways = [of('leg', 'post'), boxes.filter(isHolder), of('short_rail'), of('under_rail')];
  return ways.find((parts) => parts.length > 0) ?? of('roof_rail');
}

/** Where a table stands on its floor, from above. */
export const standsAt = (boxes: readonly SteelBox[]): readonly Across[] =>
  standsOf(boxes).map(({ corners }) => middleOf(corners));

/** How far a support stands off the line that it is drawn on, at most, in metres. */
export function offLineM(boxes: readonly SteelBox[]): number {
  const stands = standsAt(boxes);
  const off = (ats: readonly number[]) => {
    const lines = linesOf(ats);
    return ats.map((at) => at - Math.max(...lines.filter((line) => line <= at)));
  };
  return Math.max(0, ...off(stands.map(({ right }) => right)), ...off(stands.map(({ up }) => up)));
}

import type { PanelsScreen } from './panels-screen-view';

/**
 * The one line the foot of the Panels step says at rest: no panels yet, a question about them (panels that no
 * longer fit, panels nobody can reach, a roof with none), else what stands: how many, and what they make.
 */
export type PanelsLine = 'none' | 'cut' | 'shut' | 'empty' | 'total';

export function panelsLineOf(
  { total, cutCount, shut }: Pick<PanelsScreen, 'total' | 'cutCount' | 'shut'>,
  editable: boolean,
): PanelsLine {
  if (total.count === 0) return 'none';
  if (!editable) return 'total';
  if (cutCount > 0) return 'cut';
  if (shut.shut + shut.things.length > 0) return 'shut';
  return total.empty === null ? 'total' : 'empty';
}

import type { CatalogInverter } from './wiring-shapes';
import { siteKw } from './wiring-site';
import type { WiringOn } from './wiring-wants';

/** More inverters than this on a 1-phase meter is no plan: such a site needs another meter first. */
export const ON_ONE_PHASE = 8;
/** No wiring puts more panels on an inverter than this many times its own kW. */
const PANELS_MOST = 2;

/**
 * Whether a site is too big for its 1-phase meter, whatever wiring is worked out: a big site is told so at
 * once. `false` where that is not sure yet, and where the catalog has no 1-phase inverter: the maker says why.
 */
export function tooBigForOnePhase(
  { phases, offGrid, rows, kinds }: Pick<WiringOn, 'phases' | 'offGrid' | 'rows' | 'kinds'>,
  models: readonly CatalogInverter[],
): boolean {
  // A house no line comes to has no meter that says how much it takes.
  if (offGrid || phases !== 1) return false;
  const single = models.flatMap(({ spec }) =>
    spec.kind === 'inverter' && spec.phases === 1 ? [spec.acKw ?? 0] : [],
  );
  const mostKw = Math.max(0, ...single) * ON_ONE_PHASE * PANELS_MOST;
  return mostKw > 0 && siteKw({ panels: { rows, kinds } }) > mostKw;
}

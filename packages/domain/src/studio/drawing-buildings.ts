import type { Room } from './drawing-pen';
import type { PlanAsk } from './drawing-plan';
import { planExtent } from './drawing-plan';
import { scaleFor } from './drawing-view';
import { buildingsOf } from './roof-buildings';

/** Past this scale a building has a sheet of its own. */
const SITE_SCALE = 200;

/** Each building that has a table, by its roofs. */
export function buildingsWithTables({
  document,
  tables,
}: Pick<PlanAsk, 'document' | 'tables'>): readonly (readonly number[])[] {
  const withTables = new Set(tables.map(({ roof }) => roof));
  const built = buildingsOf(document).map(({ members }) => members);
  // Roofs that stand on each other in a ring are of no building.
  const alone = [...withTables].filter((roof) => !built.some((members) => members.includes(roof)));
  return [
    ...built.filter((members) => members.some((roof) => withTables.has(roof))),
    ...(alone.length === 0 ? [] : [alone]),
  ];
}

/** The roofs of each sheet: the whole site on one, or each building on its own where that shows it larger. */
export function sheetRoofs(
  plan: Pick<PlanAsk, 'document' | 'tables'>,
  upDeg: number,
  room: Room,
): readonly (readonly number[])[] {
  const buildings = buildingsWithTables(plan);
  const all = buildings.flat();
  const scale = scaleFor(planExtent(plan.document, all, upDeg), room);
  return buildings.length < 2 || scale <= SITE_SCALE ? [all] : buildings;
}

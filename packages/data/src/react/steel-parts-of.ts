import { STEEL_PART_GROUPS, steelPartGroupOf } from '@raylinea/domain';
import {
  type PartsSaid,
  type SteelAnswered,
  steelPartLinesOf,
} from '@raylinea/domain/studio-kernel';
import { tablesByEngineer } from './steel-read-of';
import type { SteelPartsGroup, SteelPartsView } from './steel-views-view';

/**
 * Parts of a steel the maker answered for every row; `price` is the hook's to add. `marked`: the rows
 * a person marked *An engineer draws it*, named apart with no count.
 */
export function steelPartsOf(
  answer: SteelAnswered,
  said: PartsSaid,
  marked: ReadonlySet<string>,
): Omit<SteelPartsView, 'price' | 'walks' | 'unweighed'> {
  const { list, cuts } = answer;
  const lines = steelPartLinesOf(answer, said);
  const groups: SteelPartsGroup[] = STEEL_PART_GROUPS.flatMap((group) => {
    const own = lines.filter((line) => steelPartGroupOf(line.part) === group);
    return own.length === 0 ? [] : [{ group, lines: own }];
  });
  const usedM = cuts.reduce((sum, plan) => sum + plan.usedM, 0);
  const buyM = cuts.reduce((sum, plan) => sum + plan.buyM, 0);
  return {
    kg: list.kg.steel + list.kg.aluminium,
    bars: list.sections.reduce((sum, section) => sum + section.bars, 0),
    barM: cuts[0]?.stock.barM ?? 0,
    leftOver: buyM > 0 ? Math.max(0, 1 - usedM / buyM) : 0,
    buyKg: list.kg.wholeBars,
    aluminiumKg: list.kg.aluminium,
    groups,
    byEngineer: tablesByEngineer(answer, marked).map((at) => at + 1),
  };
}

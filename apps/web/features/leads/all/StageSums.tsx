'use client';
import { useLeadValues, useMoneyText } from '@raylinea/data/react';
import { Chip, useFormat } from '@raylinea/ui';
import { useDealNames } from '../../shared';
import { useT } from '../words';
import type { LeadsList } from './state';

const FIELD = 'stage';

/** How many stand in each stage and what they are worth; a press shows only those. */
export function StageSums({ list }: { readonly list: LeadsList }) {
  const t = useT();
  const format = useFormat();
  const names = useDealNames();
  const { typedOf } = useMoneyText();
  const { filters } = list.state;
  const stages = useLeadValues(list.state, FIELD);
  if (stages.kind !== 'ready' || !names.isReady) return null;
  const chosen = filters.flatMap((each) =>
    each.field === FIELD && each.is === 'anyOf' ? each.values : [],
  );
  // Two boards can have a stage of one name: here it is one sum.
  const sums = new Map<string, { ids: string[]; count: number; sum: number }>();
  for (const { value, count, sumAmount } of names.stageOrder(stages.value)) {
    const name = names.stageName(value);
    const before = sums.get(name) ?? { ids: [], count: 0, sum: 0 };
    sums.set(name, {
      ids: [...before.ids, value],
      count: before.count + count,
      sum: before.sum + (sumAmount === null ? 0 : typedOf(sumAmount)),
    });
  }
  const press = (ids: readonly string[], isOn: boolean) => {
    const others = chosen.filter((each) => !ids.includes(each));
    const values = isOn ? others : [...others, ...ids];
    list.filter(FIELD, values.length === 0 ? null : { field: FIELD, is: 'anyOf', values });
  };
  return (
    <fieldset aria-label={t('leadColumn.stage')} className="flex flex-wrap gap-(--sp-2)">
      {[...sums].map(([stage, { ids, count, sum }]) => {
        const isOn = ids.every((id) => chosen.includes(id));
        return (
          <Chip key={stage} active={isOn} onClick={() => press(ids, isOn)}>
            {sum === 0
              ? t('leads.stageCount', { stage, count })
              : t('leads.stageSum', { stage, count, sum: format.compactMoney(sum) })}
          </Chip>
        );
      })}
    </fieldset>
  );
}

'use client';
import type { LeadRules } from '@raylinea/contracts';
import { SettingRow, TimeField } from '@raylinea/ui';
import { useRule } from './use-rule';
import { WeekDays } from './WeekDays';
import { useT } from './words';

/** When somebody is at work: an answer and a next call are counted in these hours only. */
export function Hours({ rules }: { readonly rules: LeadRules }) {
  const t = useT();
  const save = useRule(rules);
  const { workFrom, workTo, workDays } = rules;
  return (
    <SettingRow name={t('leadSet.work')} about={t('leadSet.workWhat')}>
      <div className="flex flex-col gap-(--sp-3)">
        <WeekDays value={workDays} onChange={(days) => save({ workDays: days })} />
        <div className="grid grid-cols-2 gap-(--sp-3)">
          <TimeField
            label={t('leadSet.from')}
            value={workFrom}
            onChange={(next) => {
              if (next !== null && next !== workFrom) save({ workFrom: next });
            }}
          />
          <TimeField
            label={t('leadSet.to')}
            value={workTo}
            onChange={(next) => {
              if (next !== null && next !== workTo) save({ workTo: next });
            }}
          />
        </div>
      </div>
    </SettingRow>
  );
}

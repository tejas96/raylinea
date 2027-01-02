'use client';
import type { LeadRules } from '@raylinea/contracts';
import { readAs, useColleagues } from '@raylinea/data/react';
import { MultiCombobox, SettingRow, Switch } from '@raylinea/ui';
import { useState } from 'react';
import { AppLink } from '../../shared';
import { useRule } from './use-rule';
import { useT } from './words';

/** Whether new leads find their person by themselves, and who takes part. */
export function GivesOut({ rules }: { readonly rules: LeadRules }) {
  const t = useT();
  const save = useRule(rules);
  const [query, setQuery] = useState('');
  const team = useColleagues(query, 'lead');
  const { givesOut, members } = rules;
  return (
    <>
      <SettingRow
        name={t('leadSet.givesOut')}
        about={
          <>
            {t('leadSet.givesOutWhat')}{' '}
            <AppLink href="/settings/areas">{t('leadSet.toAreas')}</AppLink>
          </>
        }
      >
        <Switch
          ariaLabel={t('leadSet.givesOut')}
          checked={givesOut}
          onChange={(isOn) => save({ givesOut: isOn })}
        />
      </SettingRow>
      {givesOut ? (
        <div className="border-0 border-b border-solid border-border py-(--sp-4)">
          <MultiCombobox
            label={t('leadSet.takesPart')}
            placeholder={t('leadSet.takesPartPlaceholder')}
            helper={members.length === 0 ? t('leadSet.takesPartNone') : undefined}
            value={members.map(({ id, name }) => ({ value: id, label: name }))}
            onChange={(next) => save({ memberIds: next.map(({ value }) => value) })}
            options={{
              onQuery: setQuery,
              found: readAs(team, (people) =>
                people.map(({ id, name }) => ({ value: id, label: name })),
              ),
            }}
          />
        </div>
      ) : null}
    </>
  );
}

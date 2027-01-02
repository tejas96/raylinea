'use client';
import { type ListControls, useLogSpans } from '@raylinea/data/react';
import { EVENT_ACTIONS, EVENT_AREAS } from '@raylinea/domain';
import { actionText, areaText } from '@raylinea/i18n';
import { useT } from '@raylinea/i18n/react';
import { DateRangePicker, FilterBar } from '@raylinea/ui';
import { usePersonFilter } from '../../shared';
import { isDay, type LogState } from './log-state';

/** What the log is asked: who, which part, what was done, and which days. */
export function LogFilters({ list }: { readonly list: ListControls<LogState> }) {
  const t = useT();
  const spans = useLogSpans();
  const { memberId, area, action, from, to, search = '' } = list.state;
  const person = usePersonFilter({
    label: t('log.who'),
    any: t('log.anybody'),
    chosen: memberId,
    onChange: (id) => list.set({ memberId: id ?? '' }),
  });
  // A part or an act that this release has no word for cannot be asked about by name.
  const areas = EVENT_AREAS.flatMap((value) => {
    const label = areaText(t, value);
    return label === null ? [] : [{ value, label }];
  });
  const actions = EVENT_ACTIONS.flatMap((value) => {
    const label = actionText(t, value);
    return label === null ? [] : [{ value, label }];
  });
  return (
    <FilterBar
      label={t('settings.log')}
      search={{ value: search, onChange: list.search, placeholder: t('log.search') }}
      onClear={list.clear}
      filters={[
        person,
        {
          key: 'area',
          label: t('log.area'),
          any: t('log.anyArea'),
          chosen: area === '' ? null : area,
          onChange: (next) => list.set({ area: next ?? '' }),
          options: areas,
        },
        {
          key: 'action',
          label: t('log.action'),
          any: t('log.anyAction'),
          chosen: action === '' ? null : action,
          onChange: (next) => list.set({ action: next ?? '' }),
          options: actions,
        },
      ]}
      other={{
        isAsked: isDay(from) || isDay(to),
        field: (
          <DateRangePicker
            inBar
            label={t('log.days')}
            value={isDay(from) && isDay(to) ? { from, to } : null}
            onChange={(range) => list.set({ from: range?.from ?? '', to: range?.to ?? '' })}
            presets={[
              { key: 'any', label: t('log.anyDay'), range: null },
              ...spans.map(({ key, from: first, to: last }) => ({
                key,
                label: t(`logSpan.${key}`),
                range: { from: first, to: last },
              })),
            ]}
          />
        ),
      }}
    />
  );
}

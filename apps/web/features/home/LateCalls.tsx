'use client';
import { useCompanyDays, useKnownMe, useLeads } from '@raylinea/data/react';
import { PeopleList, Text } from '@raylinea/ui';
import { AppLink, useDue, useFaces, useGo } from '../shared';
import { useT } from './words';

/** As many names as stand beside the day without a list of their own. */
const MOST = 5;
const YESTERDAY = -1;

/** Calls of the others that are late: whoever sees all leads can help before a customer is gone. */
export function LateCalls() {
  const t = useT();
  const go = useGo();
  const due = useDue();
  const me = useKnownMe()?.member?.id;
  const yesterday = useCompanyDays()?.after(YESTERDAY) ?? null;
  const filters = [{ field: 'dueOn', is: 'between', from: null, to: yesterday }] as const;
  const read = useLeads(
    { view: 'open', filters, sort: 'dueOn', direction: 'asc', page: 1, limit: MOST },
    { enabled: yesterday !== null },
  );
  const all = read.kind === 'ready' ? read.value : null;
  // One's own late calls stand on the day already.
  const shown = (all?.items ?? []).filter(({ owner }) => owner?.id !== me);
  const faceOf = useFaces([]);
  if (all === null || shown.length === 0) return null;
  const list = `/leads?${new URLSearchParams({ look: 'list', filters: JSON.stringify(filters) })}`;
  return (
    <section className="flex flex-col gap-(--sp-2)">
      <Text as="h2" variant="heading">
        {t('homeLead.late')}
      </Text>
      <PeopleList
        label={t('homeLead.late')}
        people={shown.map(({ id, customer, followUp }) => {
          const href = `/customers/${customer.id}?lead=${id}`;
          const when = followUp?.dueOn == null ? null : due(followUp.dueOn, followUp.dueTime);
          return {
            key: id,
            ...faceOf({ id: customer.id, name: customer.name, photoFileId: null }),
            said: t('homeLead.lateOne', {
              when: when?.said ?? '',
              who: followUp?.assignee.name ?? '',
            }),
            isLate: true,
            open: { href, onOpen: () => go(href) },
          };
        })}
      />
      {all.totalCount > MOST ? (
        <span className="text-sm">
          <AppLink href={list}>{t('homeLead.allLate', { count: all.totalCount })}</AppLink>
        </span>
      ) : null}
    </section>
  );
}

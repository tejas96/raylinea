'use client';
import type { Lead, TranslatedText } from '@raylinea/contracts';
import { type LeadListState, useCompanyDays, useKnownMe, useLeads } from '@raylinea/data/react';
import { PeopleList, Text } from '@raylinea/ui';
import { AppLink, useDue, useFaces, useGo, useMoment } from '../shared';
import { useT } from './words';

/** As many names as stand beside the day without a list of their own. */
const MOST = 5;
const YESTERDAY = -1;

interface SomeLeadsProps {
  readonly title: TranslatedText;
  readonly asks: Omit<LeadListState, 'page' | 'limit'>;
  /** Who has to do something, and since when. */
  readonly said: (lead: Lead) => TranslatedText;
  readonly isLate: boolean;
  /** The whole list, when there are more than stand here. */
  readonly list: string;
}

/** Leads of the others: whoever sees all of them can help before a customer is gone. One's own are on the day. */
function SomeLeads({ title, asks, said, isLate, list }: SomeLeadsProps) {
  const t = useT();
  const go = useGo();
  const me = useKnownMe()?.member?.id;
  const read = useLeads({ ...asks, page: 1, limit: MOST });
  const all = read.kind === 'ready' ? read.value : null;
  const shown = (all?.items ?? []).filter(({ owner }) => owner?.id !== me);
  const faceOf = useFaces([]);
  if (all === null || shown.length === 0) return null;
  return (
    <section className="flex flex-col gap-(--sp-2)">
      <Text as="h2" variant="heading">
        {title}
      </Text>
      <PeopleList
        label={title}
        people={shown.map((lead) => {
          const { id, customer } = lead;
          const href = `/customers/${customer.id}?lead=${id}`;
          return {
            key: id,
            ...faceOf({ id: customer.id, name: customer.name, photoFileId: null }),
            said: said(lead),
            isLate,
            open: { href, onOpen: () => go(href) },
          };
        })}
      />
      {all.totalCount > MOST ? (
        <span className="text-sm">
          <AppLink href={list}>{t('homeLead.all', { count: all.totalCount })}</AppLink>
        </span>
      ) : null}
    </section>
  );
}

const listOf = (query: Record<string, string>) =>
  `/leads?${new URLSearchParams({ look: 'list', ...query })}`;

export function NewLeads() {
  const t = useT();
  const { momentOf } = useMoment();
  return (
    <SomeLeads
      title={t('homeLead.new')}
      asks={{ view: 'unanswered', filters: [], sort: 'arrivedAt', direction: 'asc' }}
      said={({ owner, arrivedAt }) => {
        const when = momentOf(arrivedAt, 'inText');
        return owner === null
          ? t('homeLead.nobodyYet', { when })
          : t('homeLead.whoWhen', { who: owner.name, when });
      }}
      isLate={false}
      list={listOf({ view: 'unanswered' })}
    />
  );
}

export function LateCalls() {
  const yesterday = useCompanyDays()?.after(YESTERDAY) ?? null;
  return yesterday === null ? null : <CallsUntil day={yesterday} />;
}

function CallsUntil({ day }: { readonly day: string }) {
  const t = useT();
  const due = useDue();
  const filters = [{ field: 'dueOn', is: 'between', from: null, to: day }] as const;
  return (
    <SomeLeads
      title={t('homeLead.late')}
      asks={{ view: 'open', filters, sort: 'dueOn', direction: 'asc' }}
      said={({ followUp }) =>
        t('homeLead.whoWhen', {
          who: followUp?.assignee.name ?? '',
          when: followUp?.dueOn == null ? '' : due(followUp.dueOn, followUp.dueTime).said,
        })
      }
      isLate
      list={listOf({ filters: JSON.stringify(filters) })}
    />
  );
}

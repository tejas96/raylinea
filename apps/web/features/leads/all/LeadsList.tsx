'use client';
import type { Lead } from '@raylinea/contracts';
import { useAccess, useLeads } from '@raylinea/data/react';
import { Button } from '@raylinea/ui';
import { type ReactNode, useState } from 'react';
import { GiveOver, keepWalk } from '../../customer/panels';
import { RecordList, useFaces } from '../../shared';
import { useT } from '../words';
import { addressOfLead, type LeadsList as List } from './state';
import { useLeadColumns } from './use-lead-columns';
import { useLeadConditions } from './use-lead-conditions';
import { useLeadFacts } from './use-lead-facts';
import { useLeadFilters } from './use-lead-filters';
import type { useLeadMenu } from './use-lead-menu';

interface LeadsListProps {
  readonly list: List;
  readonly menuOf: ReturnType<typeof useLeadMenu>;
  /** What stands here while the chosen view has none. */
  readonly none: ReactNode;
}

/** The customer's page goes on to the next one of the list that it was opened from. */
export const walkOf = (leads: readonly Lead[]) =>
  keepWalk({
    address: `/leads${location.search}`,
    stops: leads.map(({ id, customer }) => ({ customerId: customer.id, leadId: id })),
  });

export function LeadsList({ list, menuOf, none }: LeadsListProps) {
  const t = useT();
  const { can } = useAccess();
  const facts = useLeadFacts();
  const filters = useLeadFilters(list, { hasView: true });
  const { columns: conditions, onColumn } = useLeadConditions(list);
  const rows = useLeads(list.state);
  const shown = rows.kind === 'ready' ? rows.value.items : [];
  const faceOf = useFaces(
    shown.flatMap(({ owner, designer, partner }) => [owner, designer, partner]),
  );
  const { columns, choice } = useLeadColumns(facts, faceOf);
  const [given, setGiven] = useState<readonly string[] | null>(null);
  const [isGiving, setGiving] = useState(false);
  return (
    <RecordList
      label={t('leads.title')}
      list={list}
      search={t('leads.search')}
      filters={filters}
      conditions={conditions}
      onColumn={onColumn}
      after={choice}
      rows={rows}
      first={none}
      keyOf={({ id }) => id}
      name={{
        key: 'name',
        head: t('leadColumn.name'),
        sorts: 'up',
        of: ({ customer }) => customer.name,
        href: addressOfLead,
      }}
      columns={columns}
      acts={menuOf}
      onLeave={walkOf}
      many={
        can('lead.assign')
          ? (chosen, clear) => (
              <>
                <Button
                  onClick={() => {
                    setGiven(chosen);
                    setGiving(true);
                  }}
                >
                  {t('leads.give')}
                </Button>
                <GiveOver
                  open={isGiving}
                  leads={(given ?? chosen).map((id) => ({ id, owner: null }))}
                  onClose={() => setGiving(false)}
                  onGiven={clear}
                />
              </>
            )
          : undefined
      }
    />
  );
}

'use client';
import { readAs, useAccess, useLeads } from '@raylinea/data/react';
import { Combobox, Text, TextAct } from '@raylinea/ui';
import { useState } from 'react';
import { CannotSee } from '../line/CannotSee';
import { useT } from '../words';
import { TaskOrigin } from './TaskOrigin';
import type { OpenTask } from './use-open-task';

const FOUND = 20;

/** The customer that a to-do is about: found by name, phone or town, and taken off again. */
export function AboutField({ open: { form } }: { readonly open: OpenTask }) {
  const t = useT();
  const { sees } = useAccess();
  const [isAsked, setAsked] = useState(false);
  const { subject, assignee } = form.value;
  if (subject !== null) {
    return (
      <div className="flex flex-col gap-(--sp-2)">
        <span className="flex flex-wrap items-center gap-x-(--sp-4) text-sm">
          <TaskOrigin subject={subject} />
          {subject.label === null ? null : (
            <TextAct
              onPress={() => {
                setAsked(false);
                form.set({ subject: null });
              }}
            >
              {t('task.takeOff')}
            </TextAct>
          )}
        </span>
        <CannotSee subject={subject} person={assignee} />
      </div>
    );
  }
  if (!sees('leads')) return null;
  return isAsked ? (
    <LeadPick onPick={(next) => form.set({ subject: next })} />
  ) : (
    <Text as="div">
      <TextAct onPress={() => setAsked(true)}>{t('task.linkLead')}</TextAct>
    </Text>
  );
}

interface LeadPickProps {
  readonly onPick: (subject: { kind: 'lead'; id: string; label: string }) => void;
}

function LeadPick({ onPick }: LeadPickProps) {
  const t = useT();
  const [query, setQuery] = useState('');
  const found = useLeads({ page: 1, limit: FOUND, search: query, filters: [], view: 'all' });
  return (
    <Combobox
      label={t('task.customer')}
      placeholder={t('task.customerPlaceholder')}
      value={null}
      startsOpen
      onChange={(lead) => {
        if (lead !== null) onPick({ kind: 'lead', id: lead.value, label: lead.label });
      }}
      options={{
        onQuery: setQuery,
        found: readAs(found, ({ items }) =>
          items.map(({ id, customer, place }) => ({
            value: id,
            label: customer.name,
            about: place ?? undefined,
          })),
        ),
      }}
    />
  );
}

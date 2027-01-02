'use client';
import type { Lead } from '@raylinea/contracts';
import { readAs, useLeadActs, useLeads } from '@raylinea/data/react';
import { Combobox, type ComboboxOption, RadioGroup, Text, useFormat, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, useCheck, useDealNames } from '../../shared';
import { useT } from '../words';

interface SamePanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly lead: Lead;
}

const FOUND = 20;
const FIELDS = ['name', 'phone', 'email', 'type'] as const;
type Field = (typeof FIELDS)[number];

/** Two records of one person become one: what was said with either stands in one timeline. */
export function SamePanel({ open, onClose, lead }: SamePanelProps) {
  const t = useT();
  const toast = useToast();
  const check = useCheck<'other'>();
  const { merge } = useLeadActs();
  const [query, setQuery] = useState('');
  const [other, setOther] = useState<ComboboxOption | null>(null);
  const [takes, setTakes] = useState<readonly Field[]>([]);
  const found = useLeads(
    { page: 1, limit: FOUND, search: query, filters: [], view: 'all' },
    { enabled: open },
  );
  const items = found.kind === 'ready' ? found.value.items : [];
  const theirs = items.find(({ id }) => id === other?.value) ?? null;
  const close = () => {
    setOther(null);
    setTakes([]);
    merge.clear();
    onClose();
  };
  const send = async () => {
    const isMissing = other === null ? t('customer.otherMissing') : null;
    if (!check.passes([['other', isMissing]]) || other === null) return;
    const answer = await merge.run({ id: lead.id, otherId: other.value, takes: [...takes] });
    if (answer.kind !== 'done') return;
    close();
    toast.say({ tone: 'success', title: t('customer.isOne', { name: lead.customer.name }) });
  };
  return (
    <FormPanel
      open={open}
      title={t('customer.same')}
      isDirty={other !== null}
      isOut={merge.pending}
      failure={merge.failure}
      act={t('customer.makeOne')}
      onSend={() => void send()}
      onClose={close}
    >
      <Text color="secondary">{t('customer.sameWhat', { name: lead.customer.name })}</Text>
      <Combobox
        label={t('customer.otherRecord')}
        placeholder={t('customer.otherPlaceholder')}
        value={other}
        {...check.field('other', (next: ComboboxOption | null) => {
          setOther(next);
          setTakes([]);
        })}
        options={{
          onQuery: setQuery,
          found: readAs(found, (page) =>
            page.items
              .filter(({ id }) => id !== lead.id)
              .map(({ id, customer, place }) => ({
                value: id,
                label: customer.name,
                about: place ?? undefined,
              })),
          ),
        }}
      />
      {theirs === null ? null : (
        <Differences lead={lead} other={theirs} takes={takes} onTakes={setTakes} />
      )}
    </FormPanel>
  );
}

interface DifferencesProps {
  readonly lead: Lead;
  readonly other: Lead;
  readonly takes: readonly Field[];
  readonly onTakes: (takes: readonly Field[]) => void;
}

/** Only where both say something and it is not the same: all else is filled from either. */
function Differences({ lead, other, takes, onTakes }: DifferencesProps) {
  const t = useT();
  const format = useFormat();
  const names = useDealNames();
  const say = (field: Field, { customer }: Lead) => {
    const value = customer[field];
    if (value === null) return null;
    if (field === 'phone') return format.phone(value);
    return field === 'type' ? names.type(value) : value;
  };
  return FIELDS.map((field) => {
    const [ours, theirs] = [say(field, lead), say(field, other)];
    if (ours === null || theirs === null || ours === theirs) return null;
    return (
      <RadioGroup
        key={field}
        label={t(`field.${field}`)}
        value={takes.includes(field) ? 'theirs' : 'ours'}
        onChange={(side) =>
          onTakes(side === 'theirs' ? [...takes, field] : takes.filter((each) => each !== field))
        }
        options={[
          { value: 'ours', label: ours },
          { value: 'theirs', label: theirs },
        ]}
      />
    );
  });
}

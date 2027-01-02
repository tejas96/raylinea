'use client';
import type { Lead } from '@raylinea/contracts';
import { useLeadActs } from '@raylinea/data/react';
import type { ComboboxOption } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, PersonPick } from '../../shared';
import { useT } from '../words';

interface GivePanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** One, or the many that were chosen in a list. */
  readonly leads: readonly Pick<Lead, 'id' | 'owner'>[];
  /** After they were given. */
  readonly onGiven?: () => void;
}

/** Who handles the lead from now on. They are told, and it stands in their list at once. */
export function GivePanel({ open, onClose, leads, onGiven }: GivePanelProps) {
  const t = useT();
  const { give } = useLeadActs();
  const [first] = leads;
  const isOne = leads.length === 1;
  const owner = isOne ? (first?.owner ?? null) : null;
  const saved = owner === null ? null : { value: owner.id, label: owner.name };
  const [typed, setTyped] = useState<ComboboxOption | null | undefined>(undefined);
  const value = typed === undefined ? saved : typed;
  const close = () => {
    setTyped(undefined);
    give.clear();
    onClose();
  };
  const send = async () => {
    const answer = await give.run({
      ids: leads.map(({ id }) => id),
      ownerId: value?.value ?? null,
    });
    if (answer.kind !== 'done') return;
    close();
    onGiven?.();
  };
  return (
    <FormPanel
      open={open}
      title={t('customer.give')}
      isDirty={typed !== undefined}
      isOut={give.pending}
      failure={give.failure}
      act={t('customer.giveNow', { count: leads.length })}
      onSend={() => void send()}
      onClose={close}
    >
      <PersonPick
        label={t('field.owner')}
        takes="lead"
        value={value}
        canClear
        onChange={setTyped}
      />
    </FormPanel>
  );
}

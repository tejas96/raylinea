'use client';
import type { Lead } from '@raylinea/contracts';
import { useLeadActs } from '@raylinea/data/react';
import { LOST_NOTE_MAX } from '@raylinea/domain';
import { RadioGroup, Textarea, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, useCheck, useDealNames, useSayFailure } from '../../shared';
import { useT } from '../words';

interface LostPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly lead: Lead;
}

const ROWS = 2;

/** Why a sale came to nothing, asked in the same move. It can be opened again at any time. */
export function LostPanel({ open, onClose, lead }: LostPanelProps) {
  const t = useT();
  const toast = useToast();
  const sayFailure = useSayFailure();
  const names = useDealNames();
  const { move } = useLeadActs();
  const check = useCheck<'why'>();
  const [why, setWhy] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const lost = names.boardById(lead.boardId)?.stages.find(({ meaning }) => meaning === 'lost');
  const close = () => {
    setWhy(null);
    setNote('');
    check.forget('why');
    move.clear();
    onClose();
  };
  const back = async () => {
    sayFailure(await move.run({ id: lead.id, stageId: lead.stageId }));
  };
  const send = async () => {
    const isMissing = why === null ? t('customer.whyMissing') : null;
    if (!check.passes([['why', isMissing]]) || why === null || lost === undefined) return;
    const answer = await move.run({
      id: lead.id,
      stageId: lost.id,
      lostReason: why,
      lostNote: note.trim() === '' ? null : note,
    });
    if (answer.kind !== 'done') return;
    close();
    toast.say({
      tone: 'success',
      title: t('customer.isLost'),
      act: { label: t('save.undo'), onPress: () => void back() },
    });
  };
  return (
    <FormPanel
      open={open}
      title={t('customer.whyLost')}
      isDirty={why !== null || note !== ''}
      isOut={move.pending}
      failure={move.failure}
      act={t('customer.toLost')}
      onSend={() => void send()}
      onClose={close}
    >
      <RadioGroup
        label={t('customer.reason')}
        value={why}
        onChange={(reason) => {
          check.forget('why');
          setWhy(reason);
        }}
        error={check.errorOf('why')}
        options={names.choices
          .filter(({ list, isOff }) => list === 'lostReason' && !isOff)
          .map(({ key }) => ({ value: key, label: names.lostReason(key) }))}
      />
      <Textarea
        label={t('field.note')}
        rows={ROWS}
        value={note}
        maxLength={LOST_NOTE_MAX}
        onChange={setNote}
      />
    </FormPanel>
  );
}

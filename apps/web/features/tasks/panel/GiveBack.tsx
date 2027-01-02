'use client';
import type { Task } from '@raylinea/contracts';
import { useTaskActs } from '@raylinea/data/react';
import { TASK_COMMENT_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, Dialog, Textarea, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { Failure } from '../../shared';

interface GiveBackProps {
  readonly task: Task;
  readonly open: boolean;
  readonly onClose: () => void;
  /** It is with somebody else now. */
  readonly onGone: () => void;
}

const ROWS = 3;

/** "I cannot do this": the job goes back to who gave it, with the reason. Nothing is lost on the way. */
export function GiveBack({ task, open, onClose, onGone }: GiveBackProps) {
  const t = useT();
  const toast = useToast();
  const { giveBack } = useTaskActs();
  const [reason, setReason] = useState('');
  const [isMissing, setMissing] = useState(false);
  const who = task.giver?.name ?? '';
  const send = async (): Promise<void> => {
    setMissing(reason.trim() === '');
    if (reason.trim() === '') return;
    const answer = await giveBack.run({ id: task.id, reason: reason.trim() });
    if (answer.kind !== 'done') return;
    onClose();
    onGone();
    toast.say({
      tone: 'success',
      title: t('task.isBack', { who }),
      message: t('task.named', { title: task.title }),
    });
  };
  return (
    <Dialog open={open} onClose={onClose} title={t('task.cannotAsk', { who })}>
      <div className="flex flex-col gap-(--sp-4)">
        <Textarea
          label={t('task.cannotWhy')}
          rows={ROWS}
          maxLength={TASK_COMMENT_MAX}
          value={reason}
          error={isMissing ? t('task.cannotWhyMissing', { who }) : undefined}
          onChange={(next) => {
            setReason(next);
            setMissing(false);
          }}
        />
        <Failure of={giveBack.failure} />
        <div className="flex flex-wrap justify-between gap-(--sp-2)">
          <Button variant="ghost" disabled={giveBack.pending} onClick={onClose}>
            {t('save.cancel')}
          </Button>
          <Button loading={giveBack.pending} onClick={() => void send()}>
            {t('task.giveBack')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

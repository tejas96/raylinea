'use client';
import { useDeleteAccount, useMe } from '@raylinea/data/react';
import { DELETION_WAIT_MS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, Dialog, PasswordField, SettingRow, Text, useFormat, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { Failure, useCheck } from '../../shared';
import { OwnDataRow } from './OwnDataRow';

const DAY_MS = 86_400_000;

/** The end of an account. It waits, so a person can change their mind (`Deletion` in the frame). */
export function DeleteAccount() {
  const t = useT();
  const me = useMe();
  const [isOpen, setOpen] = useState(false);
  const isWaiting = me.kind === 'ready' && me.value?.person.deletesAt !== null;
  if (isWaiting) return null;
  return (
    <SettingRow
      name={t('me.delete')}
      about={t('me.deleteWhat', { days: DELETION_WAIT_MS / DAY_MS })}
    >
      <Button
        size="sm"
        variant="secondary"
        tone="danger"
        spokenName={t('me.delete')}
        onClick={() => setOpen(true)}
      >
        {t('me.deleteAct')}
      </Button>
      <Dialog open={isOpen} onClose={() => setOpen(false)} title={t('me.deleteAsk')}>
        <DeleteForm onClose={() => setOpen(false)} />
      </Dialog>
    </SettingRow>
  );
}

function DeleteForm({ onClose }: { onClose: () => void }) {
  const t = useT();
  const format = useFormat();
  const toast = useToast();
  const remove = useDeleteAccount();
  const [password, setPassword] = useState('');
  const check = useCheck<'password'>();
  const send = async (): Promise<void> => {
    const answer = await remove.run(password);
    if (answer.kind !== 'done') return;
    onClose();
    toast.say({
      tone: 'success',
      title: t('me.deleteDone', { day: format.date(answer.output.deletesAt) }),
    });
  };
  return (
    <form
      noValidate
      method="post"
      className="flex flex-col gap-(--sp-4)"
      onSubmit={(event) => {
        event.preventDefault();
        const error = password === '' ? t('door.passwordMissing') : null;
        if (check.passes([['password', error]])) void send();
      }}
    >
      <Text>{t('me.deleteAll', { days: DELETION_WAIT_MS / DAY_MS })}</Text>
      <Text>{t('me.deleteKept')}</Text>
      <OwnDataRow />
      <PasswordField
        label={t('me.passwordCheck')}
        value={password}
        {...check.field('password', setPassword)}
      />
      <Failure of={remove.failure} />
      <div className="flex flex-wrap justify-end gap-(--sp-2)">
        <Button variant="secondary" disabled={remove.pending} onClick={onClose}>
          {t('me.cancel')}
        </Button>
        <Button submits variant="destructive" loading={remove.pending}>
          {t('me.delete')}
        </Button>
      </div>
    </form>
  );
}

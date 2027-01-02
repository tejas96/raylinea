'use client';
import { useDeleteCompany } from '@raylinea/data/react';
import { DELETION_WAIT_MS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, Dialog, Input, SettingRow, Text, useFormat, useToast } from '@raylinea/ui';
import { type FormEvent, useState } from 'react';
import { Failure } from '../../shared';
import { DownloadRow } from './DownloadRow';
import { useLogTime } from './use-log-time';

const DAY_MS = 86_400_000;
const days = DELETION_WAIT_MS / DAY_MS;

/** The end of a company. Its name is typed, and it waits, so that nobody ends it by a wrong press. */
export function DeleteCompany({ name }: { name: string }) {
  const t = useT();
  const format = useFormat();
  const toast = useToast();
  const remove = useDeleteCompany();
  const { time, isLaw } = useLogTime();
  const [isOpen, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const open = (isOpening: boolean) => {
    setOpen(isOpening);
    setTyped('');
    remove.clear();
  };
  const send = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    const answer = await remove.run(typed);
    if (answer.kind !== 'done') return;
    open(false);
    toast.say({
      tone: 'success',
      title: t('settings.deleteDone', { day: format.date(answer.output.deletesAt) }),
    });
  };
  return (
    <SettingRow name={t('settings.delete')} about={t('settings.deleteWhat', { days })}>
      <Button
        size="sm"
        variant="secondary"
        tone="danger"
        spokenName={t('settings.delete')}
        onClick={() => open(true)}
      >
        {t('me.deleteAct')}
      </Button>
      <Dialog open={isOpen} onClose={() => open(false)} title={t('settings.deleteAsk', { name })}>
        <form
          noValidate
          method="post"
          className="flex flex-col gap-(--sp-4)"
          onSubmit={(event) => void send(event)}
        >
          <Text>{t('settings.deleteAll', { days })}</Text>
          <Text>{isLaw ? t('settings.deleteLaw', { time }) : t('settings.deleteGeneral')}</Text>
          <DownloadRow />
          <Input
            label={t('settings.deleteType', { name })}
            type="handle"
            value={typed}
            onChange={setTyped}
          />
          <Failure of={remove.failure} />
          <div className="flex flex-wrap justify-end gap-(--sp-2)">
            <Button variant="secondary" disabled={remove.pending} onClick={() => open(false)}>
              {t('save.cancel')}
            </Button>
            <Button submits variant="destructive" loading={remove.pending}>
              {t('settings.delete')}
            </Button>
          </div>
        </form>
      </Dialog>
    </SettingRow>
  );
}

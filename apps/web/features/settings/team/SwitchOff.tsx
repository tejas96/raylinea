'use client';
import type { Member } from '@raylinea/contracts';
import { readAs, useColleagues, useMemberActs, useOpenWork } from '@raylinea/data/react';
import { WORK_KINDS } from '@raylinea/domain';
import { Button, Combobox, type ComboboxOption, Dialog, Text, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { Failure } from '../../shared';
import { useReader } from './words';

interface SwitchOffProps {
  readonly member: Member;
  readonly open: boolean;
  readonly onClose: () => void;
}

/** The access ends at once. Open work is not lost: somebody takes it over, or it stays and is found. */
export function SwitchOff({ member, open: isOpen, onClose }: SwitchOffProps) {
  const { t, language } = useReader();
  const toast = useToast();
  const { id, name } = member;
  const work = useOpenWork(id);
  const [query, setQuery] = useState('');
  const open = readAs(work, (all) => all.filter((each) => each.count > 0));
  const kinds = open.kind === 'ready' ? open.value : [];
  const hasLeads = kinds.some(({ kind }) => kind === 'lead');
  const people = useColleagues(query, hasLeads ? 'lead' : 'task');
  const { switchOff } = useMemberActs();
  const [heir, setHeir] = useState<ComboboxOption | null>(null);
  const said = new Intl.ListFormat(language, { type: 'conjunction' }).format(
    kinds.flatMap(({ kind, count }) => {
      const known = WORK_KINDS.find((each) => each === kind);
      return known === undefined ? [] : [t(`team.work.${known}`, { count })];
    }),
  );
  const send = async (): Promise<void> => {
    const answer = await switchOff.run({
      id,
      ...(heir === null ? {} : { handOverToId: heir.value }),
    });
    if (answer.kind !== 'done') return;
    onClose();
    toast.say({ tone: 'success', title: t('team.isOffNow', { name }) });
  };
  return (
    <Dialog open={isOpen} onClose={onClose} title={t('team.switchOffAsk', { name })}>
      <div className="flex flex-col gap-(--sp-4)">
        <Text color="secondary">{t('team.switchOffAll')}</Text>
        {kinds.length === 0 ? null : (
          <Combobox
            label={t('team.whoTakes', { work: said })}
            placeholder={t('task.whoPlaceholder')}
            value={heir}
            onChange={setHeir}
            helper={t('team.whoTakesWhat')}
            options={{
              onQuery: setQuery,
              found: readAs(people, (all) =>
                all
                  .filter((each) => each.isOn && each.id !== id)
                  .map((each) => ({ value: each.id, label: each.name })),
              ),
            }}
          />
        )}
        <Failure of={switchOff.failure} />
        <div className="flex flex-wrap justify-end gap-(--sp-2)">
          <Button variant="secondary" disabled={switchOff.pending} onClick={onClose}>
            {t('save.cancel')}
          </Button>
          <Button variant="destructive" loading={switchOff.pending} onClick={() => void send()}>
            {t('team.switchOffAct')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

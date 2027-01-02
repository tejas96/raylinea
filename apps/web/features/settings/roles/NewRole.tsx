'use client';
import type { Role } from '@raylinea/contracts';
import { useRoleActs } from '@raylinea/data/react';
import { ROLE_NAME_MAX, ROLE_NOTE_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Input, Select, Textarea } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, isCode, useCheck, useGo, useRoleAbout, useRoleName } from '../../shared';

interface NewRoleProps {
  readonly open: boolean;
  readonly roles: readonly Role[];
  /** The role to start from, where one is in view. */
  readonly from?: string;
  readonly onClose: () => void;
}

/** A role is made from one that is near to it, so nobody starts with fifty empty boxes. */
export function NewRole({ open, roles, from = '', onClose }: NewRoleProps) {
  const t = useT();
  const go = useGo();
  const roleName = useRoleName();
  const aboutOf = useRoleAbout();
  const { create } = useRoleActs();
  const check = useCheck<'name' | 'fromId'>();
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [fromId, setFromId] = useState(from);
  const choices = roles.filter(({ isOpen }) => isOpen);
  const chosen = choices.find(({ id }) => id === fromId);
  const close = () => {
    onClose();
    setName('');
    setNote('');
    setFromId(from);
    create.clear();
  };
  const send = async (): Promise<void> => {
    const passes = check.passes([
      ['name', name.trim() === '' ? t('roles.nameMissing') : null],
      ['fromId', fromId === '' ? t('roles.fromMissing') : null],
    ]);
    if (!passes) return;
    const about = note.trim();
    const answer = await create.run({
      ...{ name: name.trim(), fromId },
      ...(about === '' ? {} : { note: about }),
    });
    if (answer.kind === 'failed' && isCode(answer.error, 'NAME_TAKEN')) {
      // The name is what is wrong, so the words stand at the name.
      create.clear();
      check.passes([['name', t('roles.nameTaken')]]);
    }
    if (answer.kind !== 'done') return;
    close();
    go(`/settings/roles/${answer.output.id}`, true);
  };
  return (
    <FormPanel
      open={open}
      title={t('roles.new')}
      act={t('roles.make')}
      isDirty={name !== '' || note !== '' || fromId !== from}
      isOut={create.pending}
      failure={create.failure}
      onSend={() => void send()}
      onClose={close}
    >
      <Input
        label={t('roles.name')}
        maxLength={ROLE_NAME_MAX}
        value={name}
        {...check.field('name', setName, true)}
      />
      <Select
        label={t('roles.from')}
        placeholder={t('roles.fromPlaceholder')}
        value={fromId}
        {...check.field('fromId', setFromId)}
        options={choices.map((role) => ({ value: role.id, label: roleName(role) }))}
        helper={chosen === undefined ? t('roles.fromWhat') : aboutOf(chosen.preset)}
      />
      <Textarea
        label={t('settings.mayBeEmpty', { name: t('field.note') })}
        rows={2}
        maxLength={ROLE_NOTE_MAX}
        value={note}
        onChange={setNote}
        helper={t('roles.noteWhat')}
      />
    </FormPanel>
  );
}

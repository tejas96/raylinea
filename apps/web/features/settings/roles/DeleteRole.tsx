'use client';
import type { Role } from '@raylinea/contracts';
import { usePeopleOfRole, useRoleActs } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';
import { Button, Dialog, Select, Text, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { Failure, isCode, useGo, useRoleName } from '../../shared';

interface DeleteRoleProps {
  readonly open: boolean;
  readonly role: Role;
  readonly roles: readonly Role[];
  readonly onClose: () => void;
}

/** A role that people have goes only with a new one for them, or nobody would know what they may do. */
export function DeleteRole({ open, role, roles, onClose }: DeleteRoleProps) {
  const { t, language } = useReader();
  const go = useGo();
  const toast = useToast();
  const roleName = useRoleName();
  const { remove } = useRoleActs();
  const [moveToId, setMoveToId] = useState('');
  // An open invite can have the role too, which the count of people does not say.
  const needsNew = role.peopleCount > 0 || isCode(remove.failure, 'ROLE_IN_USE');
  const name = roleName(role);
  const people = usePeopleOfRole(role.id, { enabled: open && role.peopleCount > 0 });
  const names = people.kind === 'ready' ? people.value : [];
  const send = async (): Promise<void> => {
    const answer = await remove.run({
      id: role.id,
      ...(moveToId === '' ? {} : { moveToId }),
    });
    if (answer.kind !== 'done') return;
    toast.say({ tone: 'success', title: t('roles.isDeleted', { name }) });
    go('/settings/roles', true);
  };
  return (
    <Dialog open={open} onClose={onClose} title={t('roles.deleteAsk', { name })}>
      <div className="flex flex-col gap-(--sp-4)">
        <Text color="secondary">
          {needsNew ? t('roles.deleteMove', { count: role.peopleCount }) : t('roles.deleteFree')}
        </Text>
        {names.length === 0 ? null : (
          <Text>{new Intl.ListFormat(language, { type: 'conjunction' }).format(names)}</Text>
        )}
        {needsNew ? (
          <Select
            label={t('roles.moveTo')}
            placeholder={t('team.rolePlaceholder')}
            value={moveToId}
            onChange={setMoveToId}
            options={roles
              .filter(({ id, preset }) => id !== role.id && preset !== 'owner')
              .map((each) => ({ value: each.id, label: roleName(each) }))}
          />
        ) : null}
        <Failure of={remove.failure} />
        <div className="flex flex-wrap justify-end gap-(--sp-2)">
          <Button variant="secondary" disabled={remove.pending} onClick={onClose}>
            {t('save.cancel')}
          </Button>
          <Button
            variant="destructive"
            loading={remove.pending}
            disabled={needsNew && moveToId === ''}
            disabledReason={t('roles.moveMissing')}
            onClick={() => void send()}
          >
            {t('roles.delete')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

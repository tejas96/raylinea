'use client';
import type { Role } from '@raylinea/contracts';
import { roleChangeOf, roleFormOf, useLookAs, useRoleActs } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, type MenuItem, PageHead, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { PageMessage, useGo, useLeave, useRoleName, useSayFailure } from '../../shared';
import { useOpened } from '../opened';
import { DeleteRole } from './DeleteRole';
import { NewRole } from './NewRole';
import { RoleRights } from './RoleRights';

interface RolePageProps {
  readonly id: string;
  readonly roles: readonly Role[];
}

/** One role: what it may do, in words first and then right by right. */
export function RolePage({ id, roles }: RolePageProps) {
  const t = useT();
  const go = useGo();
  const role = roles.find((each) => each.id === id);
  if (role === undefined) {
    return (
      <PageMessage
        glyph="shield"
        title={t('roles.gone')}
        message={t('roles.goneWhat')}
        act={<Button onClick={() => go('/settings/roles')}>{t('roles.all')}</Button>}
      />
    );
  }
  return <OpenRole key={role.id} role={role} roles={roles} />;
}

function OpenRole({ role, roles }: { role: Role; roles: readonly Role[] }) {
  const t = useT();
  const go = useGo();
  const roleName = useRoleName();
  const sayFailure = useSayFailure();
  const toast = useToast();
  const { leave } = useLeave();
  const look = useLookAs();
  const { change, reset } = useRoleActs();
  const [over, setOver] = useState<'copy' | 'delete' | null>(null);
  useOpened(roleName(role));
  const seeAs = async (): Promise<boolean> => {
    const answer = await look.run({ kind: 'role', id: role.id });
    if (answer.kind === 'done') go('/', true);
    return sayFailure(answer);
  };
  const resetNow = async (): Promise<void> => {
    const answer = await reset.run({ id: role.id, version: role.version });
    if (!sayFailure(answer) || answer.kind !== 'done') return;
    const now = answer.output;
    const back = async (): Promise<void> => {
      sayFailure(await change.run(roleChangeOf(now, roleFormOf(role), now.version)));
    };
    toast.say({
      tone: 'success',
      title: t('roles.isReset'),
      act: { label: t('save.undo'), onPress: () => void back() },
    });
  };
  const more: MenuItem[] = role.isOpen
    ? [
        { key: 'copy', label: t('roles.copy'), onSelect: () => setOver('copy') },
        { key: 'reset', label: t('roles.reset'), onSelect: () => void resetNow() },
      ]
    : [];
  if (!role.isReady) {
    more.push({
      key: 'delete',
      label: t('roles.delete'),
      destructive: true,
      onSelect: () => setOver('delete'),
    });
  }
  return (
    <div>
      <PageHead
        title={roleName(role)}
        lead={t('roles.people', { count: role.peopleCount })}
        act={
          role.preset === 'owner' ? null : (
            <Button variant="secondary" loading={look.pending} onClick={() => leave(seeAs)}>
              {t('roles.lookAs')}
            </Button>
          )
        }
        more={
          more.length === 0
            ? undefined
            : { label: t('list.acts', { name: roleName(role) }), items: more }
        }
      />
      <div className="max-w-panel">
        <RoleRights role={role} roles={roles} />
      </div>
      <NewRole open={over === 'copy'} roles={roles} from={role.id} onClose={() => setOver(null)} />
      <DeleteRole
        open={over === 'delete'}
        role={role}
        roles={roles}
        onClose={() => setOver(null)}
      />
    </div>
  );
}

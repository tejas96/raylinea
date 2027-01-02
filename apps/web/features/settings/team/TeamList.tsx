'use client';
import type { Member } from '@raylinea/contracts';
import { type TeamListState, useAccess, useTeam } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Avatar, Button, FirstPage, PageHead, useFormat } from '@raylinea/ui';
import {
  RecordList,
  useFaces,
  useMoment,
  useRecords,
  useRoleName,
  useRolesNamed,
} from '../../shared';
import { Invitations } from './Invitations';

const FACE = 28;

/** Everybody who works in the company, and who is asked to. */
export function TeamList({ onInvite }: { onInvite: () => void }) {
  const t = useT();
  const format = useFormat();
  const { momentOf } = useMoment();
  const roleName = useRoleName();
  const { can } = useAccess();
  const list = useRecords<TeamListState>({ state: 'on' });
  // "Accounts" finds the people with that role too.
  const roleIds = useRolesNamed(list.state.search ?? '');
  const team = useTeam({
    ...list.state,
    ...(roleIds.length === 0 ? {} : { roleIds: roleIds.join(',') }),
  });
  const faceOf = useFaces(team.kind === 'ready' ? team.value.items : []);
  const isOff = list.state.state === 'off';
  const loginOf = ({ email, phoneE164 }: Member) =>
    email ?? (phoneE164 === null ? '' : format.phone(phoneE164));
  return (
    <div className="flex flex-col gap-(--sp-12)">
      <div>
        <PageHead
          title={t('menu.team')}
          act={can('team.manage') ? <Button onClick={onInvite}>{t('team.invite')}</Button> : null}
        />
        <RecordList<Member, TeamListState>
          bare
          label={t('menu.team')}
          rows={team}
          list={list}
          search={t('team.search')}
          keyOf={({ id }) => id}
          first={<FirstPage sentence={t('team.none')} />}
          filters={[
            {
              key: 'state',
              label: t('team.access'),
              chosen: isOff ? 'off' : null,
              any: t('team.on'),
              onChange: (next) => list.set({ state: next === 'off' ? 'off' : 'on' }),
              options: [{ value: 'off', label: t('team.off') }],
            },
          ]}
          name={{
            key: 'name',
            head: t('field.name'),
            sorts: 'up',
            of: ({ name, isMe }) => (isMe ? t('team.nameYou', { name }) : name),
            href: ({ id }) => `/settings/team/${id}`,
            mark: (member) => <Avatar size={FACE} {...faceOf(member)} />,
          }}
          columns={[
            {
              key: 'role',
              head: t('field.role'),
              width: 'middle',
              folds: 'middle',
              cell: ({ role, waitsSince }) =>
                waitsSince === null
                  ? roleName(role)
                  : t('team.roleWaits', { role: roleName(role) }),
            },
            {
              key: 'login',
              head: t('team.login'),
              width: 'wide',
              folds: 'middle',
              skipsPhone: true,
              cell: loginOf,
            },
            ...(can('team.manage')
              ? [
                  {
                    key: 'lastSeenAt' as const,
                    head: t('team.lastSeen'),
                    sorts: 'down' as const,
                    width: 'middle' as const,
                    folds: 'phone' as const,
                    cell: ({ lastSeenAt }: Member) =>
                      lastSeenAt === null ? t('team.neverSeen') : momentOf(lastSeenAt),
                  },
                ]
              : []),
          ]}
        />
      </div>
      {can('team.manage') ? <Invitations /> : null}
    </div>
  );
}

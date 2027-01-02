'use client';
import { useAccess } from '@raylinea/data/react';
import { useGo } from '../../shared';
import type { SettingsPartProps } from '../part-props';
import { InvitePanel } from './InvitePanel';
import { MemberPage } from './MemberPage';
import { TeamList } from './TeamList';

const INVITE = 'invite';

/** The people of the company, one of them, or the list with the invite open over it. */
export function TeamPart({ path: [id] }: SettingsPartProps) {
  const go = useGo();
  const { can } = useAccess();
  if (id !== undefined && id !== INVITE) return <MemberPage key={id} id={id} />;
  return (
    <>
      <TeamList onInvite={() => go('/settings/team/invite')} />
      {can('team.manage') ? (
        <InvitePanel open={id === INVITE} onClose={() => go('/settings/team')} />
      ) : null}
    </>
  );
}

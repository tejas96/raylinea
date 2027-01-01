'use client';
import { useInvitationLink, useMe } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { AppLink } from '../../shared';
import { DoorPage } from '../DoorPage';
import { DoorRead } from '../DoorRead';
import { JoinAsNew } from './JoinAsNew';
import { JoinSignedIn } from './JoinSignedIn';
import { SignInToJoin } from './SignInToJoin';

/** What an invite opens: for somebody new, for somebody who has an account, and for who is signed in. */
export function Invite({ token }: { token: string }) {
  const me = useMe();
  const person = me.kind === 'ready' ? (me.value?.person ?? null) : null;
  const link = useInvitationLink(token, person?.id ?? null);
  if (me.kind !== 'ready') return null;
  return (
    <DoorRead read={link}>
      {(invite) => {
        if (invite === null) return <InviteOver />;
        if (person !== null) return <JoinSignedIn token={token} invite={invite} person={person} />;
        return invite.next === 'signIn' ? (
          <SignInToJoin token={token} invite={invite} />
        ) : (
          <JoinAsNew token={token} invite={invite} />
        );
      }}
    </DoorRead>
  );
}

function InviteOver() {
  const t = useT();
  return (
    <DoorPage
      title={t('door.inviteOver')}
      lead={t('door.inviteOverWhy')}
      other={<AppLink href="/">{t('door.goOn')}</AppLink>}
    />
  );
}

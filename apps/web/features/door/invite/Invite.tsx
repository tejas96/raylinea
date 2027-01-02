'use client';
import type { Me } from '@raylinea/contracts';
import { useAcceptInvitation, useInvitationLink, useMe } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppLink } from '../../shared';
import { DoorPage } from '../DoorPage';
import { DoorRead } from '../DoorRead';
import { useHash } from '../use-hash';
import type { Join } from './invite-head';
import { JoinAsNew } from './JoinAsNew';
import { JoinSignedIn } from './JoinSignedIn';
import { MemberHere } from './MemberHere';
import { SignInToJoin } from './SignInToJoin';

/** What an invite opens: for somebody new, for somebody who has an account, and for who is signed in. */
export function Invite() {
  const token = useHash();
  const me = useMe();
  if (token === null) return null;
  if (token === '') return <InviteOver />;
  return (
    <DoorRead read={me}>
      {(now) => <Opened key={token} token={token} person={now?.person ?? null} />}
    </DoorRead>
  );
}

function Opened({ token, person }: { token: string; person: Me['person'] | null }) {
  const { replace } = useRouter();
  const accept = useAcceptInvitation();
  const [isJoining, setJoining] = useState(false);
  /** The page is drawn for them. A join makes somebody sign in and uses the link up: that is no news here. */
  const [guest, setGuest] = useState(person);
  if (!isJoining && guest !== person) setGuest(person);
  const link = useInvitationLink(token, guest?.id ?? null);
  const send = async (input: Parameters<Join['onJoin']>[0]): Promise<void> => {
    setJoining(true);
    const answer = await accept.run({ token, ...input });
    if (answer.kind === 'done') replace('/');
    else setJoining(false);
  };
  const join: Join = {
    isOut: isJoining,
    failure: accept.failure,
    onJoin: (input) => void send(input),
  };
  return (
    <DoorRead read={link}>
      {(invite) => {
        if (invite === null) return <InviteOver />;
        if (guest !== null && invite.next === 'member') return <MemberHere invite={invite} />;
        if (guest !== null) return <JoinSignedIn invite={invite} join={join} person={guest} />;
        return invite.next === 'signIn' ? (
          <SignInToJoin token={token} invite={invite} />
        ) : (
          <JoinAsNew invite={invite} join={join} />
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

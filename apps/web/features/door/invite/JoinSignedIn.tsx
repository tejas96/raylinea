'use client';
import type { Me } from '@raylinea/contracts';
import { useAcceptInvitation, useSignOut } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Banner, Button } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { Failure } from '../../shared';
import { DoorPage } from '../DoorPage';
import { type InviteProps, loginOf, useInviteHead } from './invite-head';

/** Somebody is signed in here. When the invite went to another address, they say which account joins. */
export function JoinSignedIn({ token, invite, person }: InviteProps & { person: Me['person'] }) {
  const t = useT();
  const { replace } = useRouter();
  const accept = useAcceptInvitation();
  const signOut = useSignOut();
  const isOther = loginOf(invite) !== (invite.email === null ? person.phoneE164 : person.email);
  const join = async (): Promise<void> => {
    const answer = await accept.run({ token });
    if (answer.kind === 'done') replace('/');
  };
  return (
    <DoorPage {...useInviteHead(invite)}>
      <Banner
        open={isOther}
        tone="warning"
        title={t('door.wrongPerson', { login: loginOf(invite), name: person.name })}
      />
      <Failure of={accept.failure ?? signOut.failure} />
      {isOther ? (
        <Button
          size="lg"
          fullWidth
          loading={signOut.pending}
          onClick={() => void signOut.run({ everywhere: false })}
        >
          {t('door.otherAccount')}
        </Button>
      ) : null}
      <Button
        size="lg"
        fullWidth
        variant={isOther ? 'secondary' : 'primary'}
        loading={accept.pending}
        onClick={() => void join()}
      >
        {t('door.joinAs', { name: person.name })}
      </Button>
    </DoorPage>
  );
}

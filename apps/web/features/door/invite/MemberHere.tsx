'use client';
import { type OpenInvitation, useSignOut } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { Failure } from '../../shared';
import { DoorPage } from '../DoorPage';
import { loginOf, useInviteHead } from './invite-head';

/** Who works in the company already has nothing to join: the invite waits for the one it was made for. */
export function MemberHere({ invite }: { readonly invite: OpenInvitation }) {
  const t = useT();
  const { replace } = useRouter();
  const signOut = useSignOut();
  return (
    <DoorPage
      {...useInviteHead(invite)}
      title={t('door.memberHere', { company: invite.companyName })}
      lead={t('door.memberHereWhat', { login: loginOf(invite) })}
    >
      <Failure of={signOut.failure} />
      <Button size="lg" fullWidth onClick={() => replace('/')}>
        {t('door.goOn')}
      </Button>
      <Button
        size="lg"
        fullWidth
        variant="secondary"
        loading={signOut.pending}
        onClick={() => void signOut.run({ everywhere: false })}
      >
        {t('door.otherAccount')}
      </Button>
    </DoorPage>
  );
}

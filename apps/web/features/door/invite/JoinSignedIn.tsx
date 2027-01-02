'use client';
import type { Me } from '@raylinea/contracts';
import { useSignOut } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Banner, Button } from '@raylinea/ui';
import { Failure } from '../../shared';
import { DoorPage } from '../DoorPage';
import { type JoinProps, loginOf, useInviteHead } from './invite-head';

/** Somebody is signed in here. When the invite went to another address, they say which account joins. */
export function JoinSignedIn({ invite, join, person }: JoinProps & { person: Me['person'] }) {
  const t = useT();
  const signOut = useSignOut();
  const isOther = loginOf(invite) !== (invite.email === null ? person.phoneE164 : person.email);
  return (
    <DoorPage {...useInviteHead(invite)}>
      <Banner
        open={isOther}
        tone="warning"
        title={t('door.wrongPerson', { login: loginOf(invite), name: person.name })}
      />
      <Failure of={join.failure ?? signOut.failure} />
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
        loading={join.isOut}
        onClick={() => join.onJoin({})}
      >
        {t('door.joinAs', { name: person.name })}
      </Button>
    </DoorPage>
  );
}

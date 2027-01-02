'use client';
import type { OpenInvitation } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button } from '@raylinea/ui';
import { useGo } from '../../shared';
import { DoorPage } from '../DoorPage';
import { withNext } from '../door-params';
import { loginOf, useInviteHead } from './invite-head';

/** The address has an account: its own password opens the door, and then this page comes back. */
export function SignInToJoin({ token, invite }: { token: string; invite: OpenInvitation }) {
  const t = useT();
  const go = useGo();
  const login = loginOf(invite);
  return (
    <DoorPage {...useInviteHead(invite)} other={t('door.inviteHasAccount', { login })}>
      <Button
        size="lg"
        fullWidth
        onClick={() => go(withNext('/sign-in', `/invite#${token}`, login))}
      >
        {t('door.signInToJoin')}
      </Button>
    </DoorPage>
  );
}

'use client';
import { useT } from '@raylinea/i18n/react';
import { Button } from '@raylinea/ui';
import { useGo } from '../../shared';
import { DoorPage } from '../DoorPage';
import { type InviteProps, loginOf, useInviteHead } from './invite-head';

/** The address has an account: its own password opens the door, and then this page comes back. */
export function SignInToJoin({ token, invite }: InviteProps) {
  const t = useT();
  const go = useGo();
  const login = loginOf(invite);
  const asked = new URLSearchParams({ login, next: `/invite/${token}` });
  return (
    <DoorPage {...useInviteHead(invite)} other={t('door.inviteHasAccount', { login })}>
      <Button size="lg" fullWidth onClick={() => go(`/sign-in?${asked.toString()}`)}>
        {t('door.signInToJoin')}
      </Button>
    </DoorPage>
  );
}

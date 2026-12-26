'use client';
import { useSessionPhase } from '@raylinea/data/react';
import { SHELL } from '@raylinea/i18n';
import { useLanguageChoice, useTranslate } from '@raylinea/i18n/react';
import { Button, DoorFrame, DoorLanguage, DoorTitle } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { HOME_ROUTE, LOGIN_ROUTE } from './constants';

/**
 * An address no route serves: what happened, in the
 * reader's language, under the front door's header, and one way home — sign in when signed out,
 * the home when signed in. A door the shell does not offer is the shell's own `ShellNotFoundScreen`.
 */
export function NotFoundScreen() {
  const t = useTranslate();
  const language = <DoorLanguage {...useLanguageChoice()} />;
  const router = useRouter();
  const signedIn = useSessionPhase() === 'signedIn';
  return (
    <DoorFrame trailing={language} identity={<DoorTitle title={t(SHELL.notFound)} />}>
      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={() => router.push(signedIn ? HOME_ROUTE : LOGIN_ROUTE)}
      >
        {t(signedIn ? SHELL.goToHome : SHELL.goToSignIn)}
      </Button>
    </DoorFrame>
  );
}

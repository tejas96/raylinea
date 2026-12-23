'use client';
import { SHELL } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { HOME_ROUTE } from '../auth';
import { EmptyShellPage } from './components/EmptyShellPage';

/**
 * A door this person's shell does not offer, inside the shell — the
 * shell is the frame, so only the heading and the way home.
 */
export function ShellNotFoundScreen() {
  const t = useTranslate();
  const router = useRouter();
  return (
    <EmptyShellPage
      title={t(SHELL.notFound)}
      action={
        <Button variant="primary" size="lg" onClick={() => router.push(HOME_ROUTE)}>
          {t(SHELL.goToHome)}
        </Button>
      }
    />
  );
}

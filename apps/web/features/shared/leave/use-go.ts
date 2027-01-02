'use client';
import { useT } from '@raylinea/i18n/react';
import { useToast } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { useLeave } from './leave-context';

/** Opens another page of the app, after the question when something here is not saved. */
export function useGo(): (href: string, isSaved?: boolean) => void {
  const t = useT();
  const toast = useToast();
  const { push } = useRouter();
  const { leave } = useLeave();
  return useCallback(
    (href: string, isSaved = false) => {
      // Without a network the browser would put its own error page in place of the whole app.
      if (!navigator.onLine) toast.say({ tone: 'danger', title: t('shell.offlineGo') });
      else leave(() => push(href), isSaved);
    },
    [push, leave, t, toast],
  );
}

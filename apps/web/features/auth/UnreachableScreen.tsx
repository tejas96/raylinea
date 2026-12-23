'use client';
import { useSession } from '@raylinea/data/react';
import { connectionWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { NoConnection } from '@raylinea/ui';

/**
 * A boot check with no answer keeps the session and asks again; it never opens the
 * door. Shown wherever the web waits on that check — the gated groups and the signup route.
 */
export function UnreachableScreen() {
  const { retryBoot } = useSession();
  const t = useTranslate();
  return <NoConnection {...connectionWords(t)} onRetry={retryBoot} />;
}

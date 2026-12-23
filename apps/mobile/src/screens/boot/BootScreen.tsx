import { useSession } from '@raylinea/data/react';
import { bootLabel, connectionWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { BootSplash, NoConnection } from '@raylinea/ui';

/**
 * While the session resolves: the wordmark and the breathing sun (`BootSplash`). A boot check with
 * no answer keeps the session and asks again.
 */
export function BootScreen() {
  const { unreachable, retryBoot } = useSession();
  const t = useTranslate();
  if (unreachable) return <NoConnection {...connectionWords(t)} onRetry={retryBoot} />;
  return <BootSplash label={bootLabel(t)} />;
}

'use client';
import { useSetupReady } from '@raylinea/data/react';
import { setupReadyWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { SetupReady } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { DOOR_PATH } from '../shell';

/**
 * *You're ready* on the web, drawn by the inside group's gate for an owner
 * whose company has not closed setup. Door one opens Leads, then records the step: the gate draws
 * the shell there once the answer lands. The demo door opens nothing until the demo lead exists.
 */
export function SetupReadyScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const ready = useSetupReady();
  return (
    <SetupReady
      read={ready.company}
      words={setupReadyWords(t)}
      demo={ready.demo}
      leaving={ready.leaving}
      onStartWithLead={() => {
        router.push(DOOR_PATH.leads);
        void ready.startWithLead();
      }}
      onOpenDemo={() => undefined}
      onRetryDemo={ready.retryDemo}
      retrying={ready.retrying}
    />
  );
}

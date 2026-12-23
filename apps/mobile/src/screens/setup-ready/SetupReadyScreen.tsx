import { useSetupReady } from '@raylinea/data/react';
import { DOOR_SEGMENT } from '@raylinea/domain';
import { setupReadyWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { SetupReady } from '@raylinea/ui';
import { Linking } from 'react-native';
import { linkingOptions } from '../../navigation/linking';
import { InsetDoor } from '../shared/InsetDoor';

/* Leads, by its public address: closing setup takes this screen away and brings the
   shell's routes in on the next render, so Leads is opened as its link, once they are. */
const LEADS_LINK = `${linkingOptions.prefixes[0]}${DOOR_SEGMENT.leads}`;

/**
 * *You're ready* on the phone, mounted for an owner whose company has not
 * closed setup. Door one records the step, then opens Leads. The demo door opens nothing
 * until the demo lead exists.
 */
export function SetupReadyScreen() {
  const { t } = useI18n();
  const ready = useSetupReady();
  /* Nothing under the insets either while the company is read. */
  if (ready.company.kind === 'loading') return null;
  return (
    <InsetDoor>
      <SetupReady
        read={ready.company}
        words={setupReadyWords(t)}
        demo={ready.demo}
        leaving={ready.leaving}
        onStartWithLead={async () => {
          await ready.startWithLead();
          void Linking.openURL(LEADS_LINK).catch(() => undefined);
        }}
        onOpenDemo={() => undefined}
        onRetryDemo={ready.retryDemo}
        retrying={ready.retrying}
      />
    </InsetDoor>
  );
}

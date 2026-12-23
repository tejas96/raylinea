import { useSetupLanguage } from '@raylinea/data/react';
import { setupLanguageWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { SetupLanguage } from '@raylinea/ui';
import { InsetDoor } from '../shared/InsetDoor';

/**
 * The first setup step on the phone, mounted for an owner whose company
 * still owes it. A tap is the provider's `setLocale`, which redraws and saves at once; the way on
 * is `useSetupLanguage`'s, and every word is `setupLanguageWords`'. This composes.
 */
export function SetupLanguageScreen() {
  const { locale, device, setLocale, t } = useI18n();
  const step = useSetupLanguage();
  return (
    <InsetDoor>
      <SetupLanguage
        words={setupLanguageWords(t, { device, failed: step.failed })}
        language={locale}
        onChoose={(next) => void setLocale(next)}
        saving={step.saving}
        onContinue={() => step.record(locale)}
        onContinueAnyway={step.putOff}
      />
    </InsetDoor>
  );
}

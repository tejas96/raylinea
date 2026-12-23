import { useSetupWhatYouSell } from '@raylinea/data/react';
import { setupWhatYouSellWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { SetupWhatYouSell } from '@raylinea/ui';
import { InsetDoor } from '../shared/InsetDoor';

/**
 * The second setup step on the phone, mounted for an owner whose company
 * still owes it. The answers, the refusal and the way on are `useSetupWhatYouSell`'s, and every
 * word is `setupWhatYouSellWords`'. This composes.
 */
export function SetupWhatYouSellScreen() {
  const { t } = useI18n();
  const step = useSetupWhatYouSell();
  return (
    <InsetDoor>
      <SetupWhatYouSell
        words={setupWhatYouSellWords(t, step)}
        segment={step.answers.segment}
        onChooseSegment={step.chooseSegment}
        typicalSystemKwp={step.answers.typicalSystemKwp}
        onDeclareSize={step.declareSize}
        saving={step.saving}
        refusals={step.refusals}
        onContinue={step.submit}
        onFinishLater={step.putOff}
      />
    </InsetDoor>
  );
}

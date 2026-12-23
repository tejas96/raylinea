import { useDayPart, useSignInScreen } from '@raylinea/data/react';
import {
  doorGreeting,
  doorStoryWords,
  doorSwitchWords,
  googleLinkWords,
  homeTitle,
  numberStepWords,
  SIGN_IN,
  signInWords,
} from '@raylinea/i18n';
import { useLanguageChoice, useTranslate } from '@raylinea/i18n/react';
import {
  DoorLanguage,
  DoorLinkStep,
  type DoorLinkStepProps,
  DoorNumberStep,
  DoorSwitch,
  SuccessDwell,
  useFormat,
} from '@raylinea/ui';
import { useNavigation } from '@react-navigation/native';
import { openGoogle } from '../../auth/google-sign-in';
import { InsetCodeStep } from '../shared/InsetCodeStep';
import { InsetDoor } from '../shared/InsetDoor';
import { useHardwareBack } from '../shared/use-hardware-back';

/**
 * The front door: phone, then code, then the success beat — which stays mounted
 * for `DONE_DWELL_MS` because the navigator swaps groups only after the dwell (`phase.tsx`).
 * The flow and its panel are `useSignInScreen`'s, the web's too; this composes.
 */
export function LoginScreen() {
  const t = useTranslate();
  const navigation = useNavigation();
  const { pack, date } = useFormat();
  const language = <DoorLanguage {...useLanguageChoice()} />;
  const { signIn, panel } = useSignInScreen(pack, openGoogle);
  const greeting = doorGreeting(t, useDayPart());
  const road = {
    question: t(SIGN_IN.newCompany),
    label: t(SIGN_IN.createCompany),
    onPress: () => navigation.navigate('CompanySignup'),
  };

  const numberStep = () => (
    <InsetDoor>
      <DoorNumberStep
        language={language}
        story={doorStoryWords(t)}
        title={{ overline: greeting, title: t(SIGN_IN.signIn), intro: t(SIGN_IN.intro) }}
        words={numberStepWords(t, {
          notice: signIn.notice,
          google: signIn.google,
          problem: signIn.state.phoneProblem,
          sending: signIn.sending,
        })}
        phone={signIn.state.phone}
        onPhone={signIn.typePhone}
        busy={signIn.busy}
        sending={signIn.sending}
        googleBusy={signIn.googleBusy}
        onPress={signIn.press}
        road={road}
      />
    </InsetDoor>
  );

  if (panel.view === 'switch') {
    const { heldWork, next } = panel.pending;
    return (
      <>
        {numberStep()}
        <DoorSwitch
          words={doorSwitchWords(t, {
            name: next.name,
            count: heldWork.count,
            date: date(heldWork.capturedAt),
          })}
          onConfirm={panel.confirm}
        />
      </>
    );
  }
  if (panel.view === 'done') {
    const { home } = panel;
    const destination = home === null ? t(SIGN_IN.companySetup) : homeTitle(t, home);
    return (
      <SuccessDwell title={t(SIGN_IN.youAreIn)} line={t(SIGN_IN.takingYouTo, { destination })} />
    );
  }
  if (panel.view === 'code') {
    return (
      <InsetCodeStep
        language={language}
        words={signInWords(t, signIn.frame, signIn.state)}
        frame={signIn.frame}
        phone={signIn.state.phone}
        code={signIn.state.code}
        onCode={signIn.typeCode}
        busy={signIn.busy}
        googleBusy={signIn.googleBusy}
        onPress={signIn.press}
      />
    );
  }
  if (panel.view === 'google-link') {
    const { frame } = panel;
    return (
      <LinkStep
        language={language}
        words={googleLinkWords(t, frame, panel.email, signIn.state.phoneProblem)}
        frame={frame}
        phone={signIn.state.phone}
        onPhone={signIn.typePhone}
        busy={signIn.busy}
        onPress={signIn.press}
      />
    );
  }
  return numberStep();
}

/**
 * The link step under the phone's insets. Android's back button takes its way back: the step is a
 * state of the door, not a route, so the navigator would close the app.
 */
function LinkStep(props: DoorLinkStepProps) {
  useHardwareBack(() => props.onPress('use-number'));
  return (
    <InsetDoor>
      <DoorLinkStep {...props} />
    </InsetDoor>
  );
}

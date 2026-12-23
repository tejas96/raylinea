'use client';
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
  DoorCodeStep,
  DoorLanguage,
  DoorLinkStep,
  DoorNumberStep,
  DoorSwitch,
  SuccessDwell,
  useFormat,
} from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useGoogleReturn, useGoogleSheet } from './hooks/use-google-sheet';

/**
 * The front door on the web: the two-field composition over the flow the
 * phone runs — `useSignInScreen` decides, `@raylinea/i18n` speaks, this composes. It also serves
 * Google's return route, so the flow Google's page interrupted resumes in the same door. The success
 * beat stays mounted because the route's gate holds the door until the dwell is over.
 */
export function SignInScreen({ companySignupHref }: { companySignupHref: string }) {
  const t = useTranslate();
  const router = useRouter();
  const { pack, date } = useFormat();
  const language = <DoorLanguage {...useLanguageChoice()} />;
  const { signIn, panel } = useSignInScreen(pack, useGoogleSheet());
  const greeting = doorGreeting(t, useDayPart());
  useGoogleReturn(signIn.returnFromGoogle);
  const road = {
    question: t(SIGN_IN.newCompany),
    label: t(SIGN_IN.createCompany),
    onPress: () => router.push(companySignupHref),
  };

  /** The number step; `task` stands in its form's place while a switch is pending. */
  const numberStep = (task?: ReactNode) => (
    <DoorNumberStep
      story={doorStoryWords(t)}
      language={language}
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
      task={task}
    />
  );

  if (panel.view === 'switch') {
    const { heldWork, next } = panel.pending;
    return numberStep(
      <DoorSwitch
        words={doorSwitchWords(t, {
          name: next.name,
          count: heldWork.count,
          date: date(heldWork.capturedAt),
        })}
        onConfirm={panel.confirm}
      />,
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
      <DoorCodeStep
        story={doorStoryWords(t)}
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
      <DoorLinkStep
        story={doorStoryWords(t)}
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

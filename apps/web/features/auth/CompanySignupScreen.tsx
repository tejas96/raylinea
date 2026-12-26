'use client';
import { createTenantSchema } from '@raylinea/contracts';
import {
  type CompanySignup,
  failureOf,
  type SignIn,
  useCompanySignupScreen,
  useSession,
  useSessionPhase,
  useSteerDroppedOnEdit,
} from '@raylinea/data/react';
import type { SessionUser } from '@raylinea/domain';
import { fieldBinder, useZodForm } from '@raylinea/forms';
import {
  COMPANY_SIGNUP,
  companyFacts,
  companyFieldWords,
  companyStepWords,
  doorStoryWords,
  explainerPagerWords,
  homeTitle,
  knownNumberWords,
  numberStepWords,
  requestSentWords,
  SIGN_IN,
  signInWords,
  signupExplainers,
  signupStepsWords,
} from '@raylinea/i18n';
import { useLanguageChoice, useTranslate } from '@raylinea/i18n/react';
import {
  DoorCodeStep,
  DoorLanguage,
  DoorNumberStep,
  SignupCompanyStep,
  SignupKnownNumber,
  SignupRequestSent,
  SignupSteps,
  SuccessDwell,
  useFormat,
} from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { HOME_ROUTE, LOGIN_ROUTE } from './constants';
import { keptReturnPath } from './return-path';
import { UnreachableScreen } from './UnreachableScreen';

/**
 * Company signup on the web: the number, the code, then three fields, over
 * the shared signup flow and the door's two-field composition. The open group holds no gate:
 * the screen opens to a new number before any session exists and to a verified number
 * without a company. Which panel shows is `useCompanySignupScreen`'s, the phone's too,
 * over the join steer it holds; this composes, and on the
 * `done` view sends a person who has a company to the link they opened signed out, else
 * to their home, once the session phase is signed in — at once for an owner who arrives
 * signed in, after the beat for a known number entered here.
 */
export function CompanySignupScreen() {
  const t = useTranslate();
  const language = <DoorLanguage {...useLanguageChoice()} />;
  const router = useRouter();
  const phase = useSessionPhase();
  const insideId = useSession().user?.id ?? null;
  const { pack } = useFormat();
  const { signIn, signup, panel, unreachable } = useCompanySignupScreen(pack);
  const sendHome = panel.view === 'done' && phase === 'signedIn';

  useEffect(() => {
    if (!sendHome) return;
    router.replace(keptReturnPath(insideId) ?? HOME_ROUTE);
  }, [sendHome, insideId, router]);

  // This route sits outside the gates, so it answers a boot check with no answer itself.
  if (unreachable) return <UnreachableScreen />;

  if (panel.view === 'known') {
    return (
      <SignupKnownNumber
        language={language}
        words={knownNumberWords(t)}
        phoneE164={panel.phoneE164}
        onEnter={panel.enter}
        onLeave={panel.leave}
      />
    );
  }
  if (panel.view === 'done') {
    const { home } = panel;
    const destination = home === null ? t(SIGN_IN.companySetup) : homeTitle(t, home);
    return (
      <SuccessDwell title={t(SIGN_IN.youAreIn)} line={t(SIGN_IN.takingYouTo, { destination })} />
    );
  }
  if (panel.view === 'sent') {
    return (
      <SignupRequestSent
        language={language}
        words={requestSentWords(t, panel.found)}
        name={panel.name}
        phoneE164={panel.phoneE164}
        onCreateInstead={() => void signup.createAnyway()}
      />
    );
  }
  if (panel.view === 'company' || panel.view === 'join') {
    return (
      <SignupDetailsStep
        user={panel.user}
        restored={panel.restored}
        joining={panel.view === 'join'}
        signup={signup}
      />
    );
  }
  if (panel.view === 'code') {
    return (
      <DoorCodeStep
        story={doorStoryWords(t)}
        language={language}
        taskMeasure="steps"
        lead={<SignupSteps words={signupStepsWords(t)} current={1} />}
        words={signInWords(t, signIn.frame, signIn.state, {
          verify: COMPANY_SIGNUP.verifyAndContinue,
          explainer: signupExplainers(t).whatTheCodeDoes,
        })}
        frame={signIn.frame}
        phone={signIn.state.phone}
        code={signIn.state.code}
        onCode={signIn.typeCode}
        busy={signIn.busy}
        googleBusy={signIn.googleBusy}
        onPress={signIn.press}
        helper={t(COMPANY_SIGNUP.codeHelper)}
      />
    );
  }
  return <SignupNumberStep signIn={signIn} onSignIn={() => router.push(LOGIN_ROUTE)} />;
}

/**
 * Step 3 — the three fields over the verified number, and the one write this screen owns.
 * The form holds only its fields; the write, the steer and their waits are
 * `useCompanySignup`'s, and every word is `companyStepWords`'. Each field is bound alone
 * (`fieldBinder`), so a keystroke re-renders one input and never this step.
 */
function SignupDetailsStep({
  user,
  restored,
  joining,
  signup,
}: {
  user: SessionUser;
  restored: boolean;
  /** The panel is `join`: the steer replaces the primary. */
  joining: boolean;
  signup: CompanySignup;
}) {
  const t = useTranslate();
  const format = useFormat();
  const language = <DoorLanguage {...useLanguageChoice()} />;
  const form = useZodForm(createTenantSchema, {
    defaultValues: { companyName: '', ownerName: user.name, city: '' },
  });
  useSteerDroppedOnEdit(signup, form.watch);
  const steered = joining ? signup.found : null;
  const writing = signup.creation === 'creating';
  const sending = signup.requesting === 'sending';
  const { helpers, ...words } = companyStepWords(t, {
    restored,
    writing,
    failure: failureOf(signup.creation),
    fieldRefused: form.formState.isSubmitted && Object.keys(form.formState.errors).length > 0,
    steer:
      steered === null
        ? null
        : {
            company: steered,
            groupedPhone: format.phone(user.phoneE164),
            failure: failureOf(signup.requesting),
          },
  });
  return (
    <SignupCompanyStep
      story={doorStoryWords(t)}
      language={language}
      words={words}
      phoneE164={user.phoneE164}
      bind={fieldBinder(form.control, (name, field) =>
        companyFieldWords(t, name, { helpers, ...field }),
      )}
      facts={writing || sending ? companyFacts(t, form.getValues()) : null}
      busy={writing || signup.checking || sending}
      onCreate={form.handleSubmit((values) => void signup.submit(values))}
      onRequestToJoin={() => void signup.requestToJoin()}
      onCreateAnyway={() => void signup.createAnyway()}
    />
  );
}

/** Step 1 — the number, under the step header, with the road back to the front door. */
function SignupNumberStep({ signIn, onSignIn }: { signIn: SignIn; onSignIn: () => void }) {
  const t = useTranslate();
  const language = <DoorLanguage {...useLanguageChoice()} />;
  return (
    <DoorNumberStep
      story={doorStoryWords(t)}
      language={language}
      taskMeasure="steps"
      lead={<SignupSteps words={signupStepsWords(t)} current={0} />}
      title={{
        title: t(COMPANY_SIGNUP.createYourCompany),
        intro: t(COMPANY_SIGNUP.intro),
        explainer: { ...signupExplainers(t).whatSignupAsks, ...explainerPagerWords(t) },
      }}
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
      helper={t(COMPANY_SIGNUP.numberHelper)}
      road={{
        question: t(COMPANY_SIGNUP.alreadyOnRaylinea),
        label: t(COMPANY_SIGNUP.signInInstead),
        onPress: onSignIn,
      }}
    />
  );
}

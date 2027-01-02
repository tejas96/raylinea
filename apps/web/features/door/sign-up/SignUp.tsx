'use client';
import { useSignUp } from '@raylinea/data/react';
import { PASSWORD_MAX, PASSWORD_MIN, PERSON_NAME_MAX } from '@raylinea/domain';
import { useReader, useRich } from '@raylinea/i18n/react';
import { Button, Input, PasswordField } from '@raylinea/ui';
import { useState } from 'react';
import { AppLink, Failure, isCode, useCheck } from '../../shared';
import { ForVisitor } from '../DoorGate';
import { DoorPage } from '../DoorPage';
import { useAsked, withNext } from '../door-params';
import { LoginField } from '../login/LoginField';
import { useLogin } from '../login/use-login';
import { usePanel } from '../panel-context';

export function SignUp() {
  // The house has no panel yet: it is laid as the company is opened, on the next page.
  usePanel(false);
  return (
    <ForVisitor>
      <SignUpForm />
    </ForVisitor>
  );
}

function SignUpForm() {
  const { t, language } = useReader();
  const rich = useRich();
  const { next } = useAsked();
  const login = useLogin();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const signUp = useSignUp();
  const check = useCheck<'name' | 'login' | 'password'>();

  const send = async (): Promise<void> => {
    const answer = await signUp.run({ ...login.sent, name: name.trim(), password, language });
    if (answer.kind !== 'failed') return;
    // The one thing here that the server reads and this page cannot: an address or a number.
    if (isCode(answer.error, 'VALIDATION_FAILED')) {
      signUp.clear();
      check.passes([['login', t('door.loginUnread')]]);
    }
  };

  return (
    <DoorPage
      title={t('door.signUp')}
      onSend={() => {
        const passes = check.passes([
          ['name', name.trim() === '' ? t('door.nameMissing') : null],
          ['login', login.sent.login === '' ? t('door.loginMissing') : null],
          [
            'password',
            password.length < PASSWORD_MIN
              ? t('door.passwordShort', { count: PASSWORD_MIN })
              : null,
          ],
        ]);
        if (passes) void send();
      }}
      other={rich('door.hasAccount', {
        link: (words) => <AppLink href={withNext('/sign-in', next)}>{words}</AppLink>,
      })}
    >
      <Input
        label={t('door.name')}
        name="name"
        autoComplete="name"
        maxLength={PERSON_NAME_MAX}
        value={name}
        {...check.field('name', setName, true)}
      />
      <LoginField of={login} {...check.field('login', login.setTyped)} isNew />
      <PasswordField
        isNew
        label={t('door.password')}
        maxLength={PASSWORD_MAX}
        value={password}
        {...check.field('password', setPassword)}
        helper={t('door.passwordRule', { count: PASSWORD_MIN })}
      />
      <Failure of={signUp.failure} />
      <Button submits size="lg" fullWidth loading={signUp.pending}>
        {t('door.continue')}
      </Button>
    </DoorPage>
  );
}

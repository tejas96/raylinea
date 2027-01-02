'use client';
import { type NamedDevice, useSignIn } from '@raylinea/data/react';
import { useRich, useT } from '@raylinea/i18n/react';
import { Banner, Button, PasswordField } from '@raylinea/ui';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { AppLink, Failure, useCheck } from '../../shared';
import { ForVisitor } from '../DoorGate';
import { DoorPage } from '../DoorPage';
import { useAsked, withNext } from '../door-params';
import { LoginField } from '../login/LoginField';
import { useLogin } from '../login/use-login';
import { DeviceLimit } from './DeviceLimit';

export function SignIn() {
  const { login } = useAsked();
  return (
    <ForVisitor>
      <SignInForm key={login} known={login} />
    </ForVisitor>
  );
}

function SignInForm({ known }: { known: string }) {
  const t = useT();
  const rich = useRich();
  const { next } = useAsked();
  const isReset = useSearchParams().has('new-password');
  const login = useLogin(known);
  const [password, setPassword] = useState('');
  const [devices, setDevices] = useState<readonly NamedDevice[] | null>(null);
  const signIn = useSignIn();
  const check = useCheck<'login' | 'password'>();

  const send = async (signOutDeviceId?: string): Promise<void> => {
    const answer = await signIn.run({ ...login.sent, password, signOutDeviceId });
    if (answer.kind !== 'done') return;
    setDevices(answer.output.kind === 'deviceLimit' ? answer.output.devices : null);
  };

  if (devices !== null) {
    return (
      <DeviceLimit
        devices={devices}
        isOut={signIn.pending}
        failure={signIn.failure}
        onChoose={(id) => void send(id)}
        onBack={() => {
          setDevices(null);
          signIn.clear();
        }}
      />
    );
  }
  return (
    <DoorPage
      title={t('door.signIn')}
      lead={next === null || next === '/' ? undefined : t('door.signInToOpen')}
      onSend={() => {
        const passes = check.passes([
          ['login', login.sent.login === '' ? t('door.loginMissing') : null],
          ['password', password === '' ? t('door.passwordMissing') : null],
        ]);
        if (passes) void send();
      }}
      other={rich('door.newHere', {
        link: (words) => <AppLink href={withNext('/sign-up', next)}>{words}</AppLink>,
      })}
    >
      <Banner
        open={isReset && signIn.failure === null}
        tone="success"
        title={t('door.resetDone')}
      />
      <LoginField of={login} {...check.field('login', login.setTyped, known === '')} />
      <PasswordField
        label={t('door.password')}
        value={password}
        {...check.field('password', setPassword, known !== '')}
        labelEnd={<AppLink href="/forgot">{t('door.forgotIt')}</AppLink>}
      />
      <Failure of={signIn.failure} />
      <Button submits size="lg" fullWidth loading={signIn.pending}>
        {t('door.signIn')}
      </Button>
    </DoorPage>
  );
}

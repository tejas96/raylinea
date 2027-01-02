'use client';
import { readRecoveryCode, useRecover } from '@raylinea/data/react';
import { PASSWORD_MAX, PASSWORD_MIN, RECOVERY_CODE_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, Input, PasswordField, TextAct } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppLink, Failure, isCode, useCheck } from '../../shared';
import { DoorPage } from '../DoorPage';
import { LoginField } from '../login/LoginField';
import { useLogin } from '../login/use-login';

/** The way in for an owner who kept the code: a new password, and nobody else is asked. */
export function Recover({ onOther }: { onOther: () => void }) {
  const t = useT();
  const { replace } = useRouter();
  const login = useLogin();
  const recover = useRecover();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const check = useCheck<'login' | 'code' | 'password'>();
  const count = PASSWORD_MIN;
  const send = async (): Promise<void> => {
    const answer = await recover.run({ ...login.sent, code, password });
    if (answer.kind === 'done') replace('/');
    if (answer.kind !== 'failed' || !isCode(answer.error, 'VALIDATION_FAILED')) return;
    recover.clear();
    check.passes([['login', t('door.loginUnread')]]);
  };
  const codeError = () => {
    if (code.trim() === '') return t('door.codeMissing');
    return readRecoveryCode(code) === null ? t('door.codeUnread') : null;
  };
  return (
    <DoorPage
      title={t('door.recover')}
      lead={t('door.recoverWhat')}
      onSend={() => {
        const passes = check.passes([
          ['login', login.sent.login === '' ? t('door.loginMissing') : null],
          ['code', codeError()],
          ['password', password.length < count ? t('door.passwordShort', { count }) : null],
        ]);
        if (passes) void send();
      }}
      other={
        <span className="flex flex-wrap gap-x-(--sp-6) gap-y-(--sp-2)">
          <AppLink href="/sign-in">{t('door.backToSignIn')}</AppLink>
          <TextAct onPress={onOther}>{t('door.noCode')}</TextAct>
        </span>
      }
    >
      <LoginField of={login} {...check.field('login', login.setTyped, true)} />
      <Input
        label={t('door.code')}
        name="recovery-code"
        autoComplete="off"
        maxLength={RECOVERY_CODE_MAX}
        value={code}
        {...check.field('code', setCode)}
      />
      <PasswordField
        isNew
        label={t('door.newPassword')}
        maxLength={PASSWORD_MAX}
        value={password}
        {...check.field('password', setPassword)}
        helper={t('door.passwordRule', { count })}
      />
      <Failure of={recover.failure} />
      <Button submits size="lg" fullWidth loading={recover.pending}>
        {t('door.savePassword')}
      </Button>
    </DoorPage>
  );
}

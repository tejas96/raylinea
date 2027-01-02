'use client';
import { useKnownMe, useMakeRecoveryCode } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, PasswordField, Text, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import { saveFile } from '../../../lib/save-file';
import { StepFoot } from '../../home';
import { FormPanel, isCode, useCheck, useCopy, useOpening } from '../../shared';

/** An owner's own way in for the day the password is lost. The password says that it is really them. */
export function RecoveryPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const madeAt = useKnownMe()?.person.recoveryMadeAt ?? null;
  const make = useMakeRecoveryCode();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const check = useCheck<'password'>();
  useOpening(open, () => {
    setPassword('');
    setCode(null);
  });
  const close = () => {
    onClose();
    make.clear();
    check.passes([]);
  };
  const send = async (): Promise<void> => {
    const answer = await make.run(password);
    if (answer.kind === 'done') setCode(answer.output);
    if (answer.kind !== 'failed' || !isCode(answer.error, 'WRONG_PASSWORD')) return;
    make.clear();
    check.passes([['password', t('refusal.wrongPassword')]]);
  };
  return (
    <FormPanel
      open={open}
      title={t('me.recovery')}
      act={code === null ? t('me.recoveryMake') : undefined}
      isDirty={code === null && password !== ''}
      isOver={code !== null}
      isOut={make.pending}
      failure={make.failure}
      onClose={close}
      onSend={() => {
        const isEmpty = password === '';
        if (check.passes([['password', isEmpty ? t('door.passwordMissing') : null]])) void send();
      }}
    >
      {code === null ? (
        <>
          <Text>
            {t('me.recoveryNone')} {madeAt === null ? null : t('me.recoveryEnds')}
          </Text>
          <PasswordField
            label={t('me.passwordCheck')}
            value={password}
            {...check.field('password', setPassword, true)}
          />
        </>
      ) : (
        <Made code={code} />
      )}
    </FormPanel>
  );
}

/** The one time that it can be read. */
function Made({ code }: { code: string }) {
  const t = useT();
  const copy = useCopy();
  const format = useFormat();
  const person = useKnownMe()?.person;
  const phone = person?.phoneE164 ?? null;
  const login = person?.email ?? (phone === null ? '' : format.phone(phone));
  const save = () => {
    const address = `${location.origin}/forgot`;
    const text = t('me.recoveryFile', { login, code, address, have: t('door.haveCode') });
    saveFile(`${t('me.recovery')}.txt`, text, 'text/plain;charset=utf-8');
  };
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <Text>{t('me.recoveryKeep')}</Text>
      <div className="rounded-md bg-muted px-(--sp-4) py-(--sp-3) select-all">
        <Text variant="heading">{code}</Text>
      </div>
      <div className="flex flex-wrap gap-(--sp-2)">
        <Button size="sm" onClick={save}>
          {t('me.recoverySave')}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => copy(code)}>
          {t('copy.act')}
        </Button>
      </div>
      <StepFoot step="account.recovery" isOver />
    </div>
  );
}

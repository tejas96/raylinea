'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { PASSWORD_MAX, PASSWORD_MIN } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, PasswordField } from '@raylinea/ui';
import { type ReactNode, useState } from 'react';
import { Failure, useCheck } from '../../shared';
import { DoorPage } from '../DoorPage';

interface NewPasswordFormProps {
  readonly title: TranslatedText;
  readonly lead?: TranslatedText;
  readonly isOut: boolean;
  readonly failure: unknown;
  readonly onSave: (password: string) => void;
  readonly other: ReactNode;
}

/** One password, once: it can be looked at, so typing it twice would only be work. */
export function NewPasswordForm({
  title,
  lead,
  isOut,
  failure,
  onSave,
  other,
}: NewPasswordFormProps) {
  const t = useT();
  const [password, setPassword] = useState('');
  const check = useCheck<'password'>();
  const count = PASSWORD_MIN;
  return (
    <DoorPage
      title={title}
      lead={lead}
      onSend={() => {
        const isShort = password.length < PASSWORD_MIN;
        const error = isShort ? t('door.passwordShort', { count }) : null;
        if (check.passes([['password', error]])) onSave(password);
      }}
      other={other}
    >
      <PasswordField
        isNew
        label={t('door.newPassword')}
        maxLength={PASSWORD_MAX}
        value={password}
        {...check.field('password', setPassword, true)}
        helper={t('door.passwordRule', { count })}
      />
      <Failure of={failure} />
      <Button submits size="lg" fullWidth loading={isOut}>
        {t('door.savePassword')}
      </Button>
    </DoorPage>
  );
}

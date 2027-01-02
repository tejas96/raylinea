'use client';
import type { Me } from '@raylinea/contracts';
import { useSignIn } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, Dialog, PasswordField, Text } from '@raylinea/ui';
import { useState } from 'react';
import { Failure, useCheck } from '../../shared';

interface SignInAgainProps {
  readonly open: boolean;
  /** Who the page under it belongs to. */
  readonly person: Me['person'];
  readonly onClose: () => void;
  /** The door has to ask more than a password: it has the whole page for it. */
  readonly onElsewhere: () => void;
}

/** The session ended under what somebody typed: the password opens it again, and the page goes on. */
export function SignInAgain({ open, person, onClose, onElsewhere }: SignInAgainProps) {
  const t = useT();
  return (
    <Dialog open={open} onClose={onClose} title={t('elsewhere.signInTitle')}>
      <PasswordForm
        login={person.email ?? person.phoneE164 ?? ''}
        onClose={onClose}
        onElsewhere={onElsewhere}
      />
    </Dialog>
  );
}

function PasswordForm({
  login,
  onClose,
  onElsewhere,
}: Pick<SignInAgainProps, 'onClose' | 'onElsewhere'> & { login: string }) {
  const t = useT();
  const signIn = useSignIn();
  const [password, setPassword] = useState('');
  const check = useCheck<'password'>();
  const send = async (): Promise<void> => {
    const answer = await signIn.run({ login, password });
    if (answer.kind !== 'done') return;
    onClose();
    if (answer.output.kind === 'deviceLimit') onElsewhere();
  };
  return (
    <form
      noValidate
      method="post"
      className="flex flex-col gap-(--sp-4)"
      onSubmit={(event) => {
        event.preventDefault();
        const error = password === '' ? t('door.passwordMissing') : null;
        if (check.passes([['password', error]])) void send();
      }}
    >
      <Text color="secondary">{t('elsewhere.signInAs', { login })}</Text>
      <PasswordField
        label={t('door.password')}
        value={password}
        {...check.field('password', setPassword, true)}
      />
      <Failure of={signIn.failure} />
      <Button submits fullWidth loading={signIn.pending}>
        {t('door.signIn')}
      </Button>
    </form>
  );
}

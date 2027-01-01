'use client';
import type { Me } from '@raylinea/contracts';
import { useChangeLogin } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Input, PasswordField, PhoneField, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { isCode, useCheck } from '../../shared';
import { FormPanel } from '../FormPanel';

/** The two addresses together, for one of them must stay. The password says that it is really them. */
export function LoginPanel({
  me,
  open,
  onClose,
}: {
  me: Me /** The field that was pressed: it has the keyboard. */;
  open: 'email' | 'phone' | null;
  onClose: () => void;
}) {
  const t = useT();
  const toast = useToast();
  const change = useChangeLogin();
  const saved = { email: me.person.email ?? '', phone: me.person.phoneE164 ?? '', password: '' };
  const [typed, setTyped] = useState(saved);
  const check = useCheck<'email' | 'phone' | 'password'>();
  const isDirty = JSON.stringify(typed) !== JSON.stringify(saved);

  const close = () => {
    setTyped(saved);
    change.clear();
    check.passes([]);
    onClose();
  };
  const send = async (): Promise<void> => {
    const email = typed.email.trim();
    const answer = await change.run({
      email: email === '' ? null : email,
      phoneE164: typed.phone === '' ? null : typed.phone,
      password: typed.password,
    });
    if (answer.kind === 'done') {
      close();
      toast.say({ tone: 'success', title: t('me.loginDone') });
    } else if (answer.kind === 'failed' && isCode(answer.error, 'WRONG_PASSWORD')) {
      change.clear();
      check.passes([['password', t('refusal.wrongPassword')]]);
    }
  };
  const isEmail = typed.email.trim() === '' || /^\S+@\S+\.\S+$/.test(typed.email.trim());
  return (
    <FormPanel
      open={open !== null}
      title={t('me.loginNew')}
      isDirty={isDirty}
      isOut={change.pending}
      failure={change.failure}
      onClose={close}
      onSend={() => {
        const hasNone = typed.email.trim() === '' && typed.phone === '';
        const passes = check.passes([
          ['email', hasNone ? t('refusal.noAddress') : null],
          ['email', isEmail ? null : t('me.emailUnread')],
          ['password', typed.password === '' ? t('door.passwordMissing') : null],
        ]);
        if (passes) void send();
      }}
    >
      <Input
        label={t('me.email')}
        type="email"
        name="email"
        autoComplete="email"
        value={typed.email}
        {...check.field(
          'email',
          (email) => setTyped((before) => ({ ...before, email })),
          open === 'email',
        )}
      />
      <PhoneField
        label={t('me.phone')}
        value={typed.phone}
        {...check.field(
          'phone',
          (phone: string) => setTyped((before) => ({ ...before, phone })),
          open === 'phone',
        )}
      />
      <PasswordField
        label={t('me.passwordCheck')}
        value={typed.password}
        {...check.field('password', (password) => setTyped((before) => ({ ...before, password })))}
      />
    </FormPanel>
  );
}

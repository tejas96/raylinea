'use client';
import { useChangePassword } from '@raylinea/data/react';
import { PASSWORD_MAX, PASSWORD_MIN } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { PasswordField, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { isCode, useCheck } from '../../shared';
import { FormPanel } from '../FormPanel';

const NOTHING = { current: '', next: '' };
export function PasswordPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const toast = useToast();
  const change = useChangePassword();
  const [typed, setTyped] = useState(NOTHING);
  const check = useCheck<'current' | 'next'>();
  const count = PASSWORD_MIN;
  const close = () => {
    setTyped(NOTHING);
    change.clear();
    check.passes([]);
    onClose();
  };
  const refuse = (error: unknown) => {
    const isWrong = isCode(error, 'WRONG_PASSWORD');
    const isSame = isCode(error, 'SAME_PASSWORD');
    if (!isWrong && !isSame) return;
    change.clear();
    check.passes([
      ['current', isWrong ? t('refusal.wrongPassword') : null],
      ['next', isSame ? t('refusal.samePassword') : null],
    ]);
  };
  const send = async (): Promise<void> => {
    const answer = await change.run(typed);
    if (answer.kind === 'failed') refuse(answer.error);
    if (answer.kind !== 'done') return;
    close();
    toast.say({ tone: 'success', title: t('me.passwordDone') });
  };
  return (
    <FormPanel
      open={open}
      title={t('me.passwordNew')}
      isDirty={typed.current !== '' || typed.next !== ''}
      isOut={change.pending}
      failure={change.failure}
      onClose={close}
      onSend={() => {
        const isShort = typed.next.length < PASSWORD_MIN;
        const passes = check.passes([
          ['current', typed.current === '' ? t('door.passwordMissing') : null],
          ['next', isShort ? t('door.passwordShort', { count }) : null],
        ]);
        if (passes) void send();
      }}
    >
      <PasswordField
        label={t('me.passwordNow')}
        name="current-password"
        value={typed.current}
        {...check.field(
          'current',
          (current) => setTyped((before) => ({ ...before, current })),
          open,
        )}
      />
      <PasswordField
        isNew
        label={t('door.newPassword')}
        name="new-password"
        maxLength={PASSWORD_MAX}
        value={typed.next}
        {...check.field('next', (next) => setTyped((before) => ({ ...before, next })))}
        helper={t('me.passwordWhat')}
      />
    </FormPanel>
  );
}

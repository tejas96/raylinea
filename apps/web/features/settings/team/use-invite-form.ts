'use client';
import { useLastRole, useMarketRules, useRoles } from '@raylinea/data/react';
import { PASSWORD_MIN } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { useState } from 'react';
import { useCheck } from '../../shared';

const EMPTY = { name: '', email: '', phone: '', roleId: '', password: '' } as const;
export type InviteTyped = Readonly<Record<keyof typeof EMPTY, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Nobody is asked to be the owner: that is handed over. */
const OWNER = 'owner';
/** Whom a company asks first, most days. */
const FIRST = 'sales';

/** What is typed for a new person, and what is wrong in it. The role stands as it was given last. */
export function useInviteForm() {
  const t = useT();
  const roles = useRoles();
  const lastRole = useLastRole();
  const rules = useMarketRules();
  const check = useCheck<keyof InviteTyped>();
  const [typed, setTyped] = useState<InviteTyped>(EMPTY);
  // With a link they choose their own password; with one from hand to hand they start today.
  const [way, setWay] = useState<'link' | 'password'>('link');
  const choices =
    roles.kind === 'ready' ? roles.value.filter(({ preset }) => preset !== OWNER) : [];
  const last = lastRole.kind === 'ready' ? lastRole.value : null;
  const start =
    choices.find(({ id }) => id === last) ??
    choices.find(({ isReady, preset }) => isReady && preset === FIRST);
  const whole: InviteTyped = {
    ...typed,
    name: typed.name.trim(),
    email: typed.email.trim(),
    roleId: typed.roleId === '' ? (start?.id ?? '') : typed.roleId,
  };
  const emailProblem = () => {
    if (whole.email === '') return whole.phone === '' ? t('team.loginMissing') : null;
    return EMAIL.test(whole.email) ? null : t('me.emailUnread');
  };
  const isPhone = (phone: string) => rules.kind !== 'ready' || rules.value.isPhone(phone);
  const isShort = way === 'password' && whole.password.length < PASSWORD_MIN;
  return {
    check,
    choices,
    typed,
    whole,
    way,
    setWay,
    set: (part: Partial<InviteTyped>) => setTyped((before) => ({ ...before, ...part })),
    isDirty: Object.values(typed).some((value) => value !== ''),
    passes: () =>
      check.passes([
        ['name', whole.name === '' ? t('team.nameMissing') : null],
        ['email', emailProblem()],
        ['phone', whole.phone === '' || isPhone(whole.phone) ? null : t('me.phoneUnread')],
        ['password', isShort ? t('door.passwordRule', { count: PASSWORD_MIN }) : null],
        ['roleId', whole.roleId === '' ? t('team.roleMissing') : null],
      ]),
    clear: () => setTyped(EMPTY),
  };
}

export type InviteForm = ReturnType<typeof useInviteForm>;

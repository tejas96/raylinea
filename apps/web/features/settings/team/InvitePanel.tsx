'use client';
import type { SentInvitation } from '@raylinea/contracts';
import { useInvitationActs, useMarketRules, useRoles } from '@raylinea/data/react';
import { PERSON_NAME_MAX, ROLE_PRESETS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Input, PhoneField, Select } from '@raylinea/ui';
import { useState } from 'react';
import { StepFoot } from '../../home';
import { FormPanel, useCheck, useRoleAbout, useRoleName } from '../../shared';
import { SendLink } from './SendLink';

const EMPTY = { name: '', email: '', phone: '', roleId: '' } as const;
type Typed = Readonly<Record<keyof typeof EMPTY, string>>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Nobody is asked to be the owner: that is handed over. */
const OWNER = ROLE_PRESETS[0];

/** Three fields make a link, and the link goes out by the sender's own mail or chat. */
export function InvitePanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const roleName = useRoleName();
  const aboutOf = useRoleAbout();
  const roles = useRoles();
  const rules = useMarketRules();
  const { invite } = useInvitationActs();
  const check = useCheck<keyof Typed>();
  const [typed, setTyped] = useState<Typed>(EMPTY);
  const [sent, setSent] = useState<SentInvitation | null>(null);
  const set = (part: Partial<Typed>) => setTyped({ ...typed, ...part });
  const choices =
    roles.kind === 'ready' ? roles.value.filter(({ preset }) => preset !== OWNER) : [];
  const again = () => {
    setSent(null);
    setTyped(EMPTY);
    invite.clear();
  };
  const isPhone = (phone: string) => rules.kind !== 'ready' || rules.value.isPhone(phone);
  const emailProblem = (email: string, phone: string) => {
    if (email === '') return phone === '' ? t('team.loginMissing') : null;
    return EMAIL.test(email) ? null : t('me.emailUnread');
  };
  const passes = ({ name, email, phone, roleId }: Typed) =>
    check.passes([
      ['name', name === '' ? t('team.nameMissing') : null],
      ['email', emailProblem(email, phone)],
      ['phone', phone === '' || isPhone(phone) ? null : t('me.phoneUnread')],
      ['roleId', roleId === '' ? t('team.roleMissing') : null],
    ]);
  const send = async (): Promise<void> => {
    const whole = { ...typed, name: typed.name.trim(), email: typed.email.trim() };
    if (!passes(whole)) return;
    const { name, email, phone, roleId } = whole;
    const answer = await invite.run({
      name,
      roleId,
      ...(email === '' ? {} : { email }),
      ...(phone === '' ? {} : { phoneE164: phone }),
    });
    if (answer.kind === 'done') setSent(answer.output);
  };
  const phone = check.field('phone', (value: string) => set({ phone: value }));
  const close = () => {
    onClose();
    again();
  };
  return (
    <FormPanel
      open={open}
      title={sent === null ? t('team.invite') : t('team.linkFor', { name: sent.invitation.name })}
      act={sent === null ? t('team.inviteMake') : t('team.inviteAnother')}
      isDirty={sent === null && Object.values(typed).some((value) => value !== '')}
      isOver={sent !== null}
      isOut={invite.pending}
      failure={invite.failure}
      onSend={sent === null ? () => void send() : again}
      onClose={close}
    >
      {sent === null ? (
        <>
          <Input
            label={t('team.whoName')}
            maxLength={PERSON_NAME_MAX}
            value={typed.name}
            {...check.field('name', (name) => set({ name }), true)}
          />
          <Input
            label={t('team.whoEmail')}
            type="email"
            value={typed.email}
            {...check.field('email', (email) => set({ email }))}
          />
          <PhoneField
            label={t('team.whoPhone')}
            value={typed.phone}
            onChange={phone.onChange}
            error={phone.error}
            helper={t('team.whoPhoneWhat')}
          />
          <Select
            label={t('field.role')}
            placeholder={t('team.rolePlaceholder')}
            value={typed.roleId}
            {...check.field('roleId', (roleId: string) => set({ roleId }))}
            options={choices.map((each) => ({
              value: each.id,
              label: roleName(each),
              about: aboutOf(each.preset),
            }))}
          />
        </>
      ) : (
        <>
          <SendLink use="invite" to={sent.invitation} secret={sent.secret} />
          <StepFoot step="team.invite" />
        </>
      )}
    </FormPanel>
  );
}

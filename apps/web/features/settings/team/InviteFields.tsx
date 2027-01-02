'use client';
import { PERSON_NAME_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Input, PasswordField, PhoneField, SegmentedControl, Select, Text } from '@raylinea/ui';
import { useRoleAbout, useRoleName } from '../../shared';
import type { InviteForm } from './use-invite-form';

/** Who the new person is, what they may do, and how they get in the first time. */
export function InviteFields({ form }: { form: InviteForm }) {
  const t = useT();
  const roleName = useRoleName();
  const aboutOf = useRoleAbout();
  const { check, choices, typed, whole, way, setWay, set } = form;
  const phone = check.field('phone', (value: string) => set({ phone: value }));
  return (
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
        value={whole.roleId}
        {...check.field('roleId', (roleId: string) => set({ roleId }))}
        options={choices.map((each) => ({
          value: each.id,
          label: roleName(each),
          about: aboutOf(each.preset),
        }))}
      />
      <SegmentedControl
        ariaLabel={t('team.way')}
        value={way}
        onChange={setWay}
        options={[
          { value: 'link', label: t('team.wayLink') },
          { value: 'password', label: t('team.wayPassword') },
        ]}
      />
      {way === 'password' ? (
        <>
          <PasswordField
            label={t('team.passwordTemporary')}
            value={typed.password}
            isNew
            {...check.field('password', (password) => set({ password }))}
          />
          <Text color="secondary">{t('team.wayPasswordWhat')}</Text>
        </>
      ) : null}
    </>
  );
}

'use client';
import { PASSWORD_MAX, PASSWORD_MIN, PERSON_NAME_MAX } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { Button, Input, PasswordField, Text } from '@raylinea/ui';
import { useState } from 'react';
import { Failure, useCheck } from '../../shared';
import { DoorPage } from '../DoorPage';
import { type JoinProps, loginOf, useInviteHead } from './invite-head';

/** Somebody new: the name as their company typed it, and a password of their own. */
export function JoinAsNew({ invite, join }: JoinProps) {
  const { t, language } = useReader();
  const [name, setName] = useState(invite.name);
  const [password, setPassword] = useState('');
  const check = useCheck<'name' | 'password'>();
  const count = PASSWORD_MIN;
  return (
    <DoorPage
      {...useInviteHead(invite)}
      onSend={() => {
        const isShort = password.length < PASSWORD_MIN;
        const passes = check.passes([
          ['name', name.trim() === '' ? t('door.nameMissing') : null],
          ['password', isShort ? t('door.passwordShort', { count }) : null],
        ]);
        if (passes) join.onJoin({ name: name.trim(), password, language });
      }}
    >
      <Text color="secondary">{t('door.inviteHow', { login: loginOf(invite) })}</Text>
      <Input
        label={t('door.name')}
        name="name"
        autoComplete="name"
        maxLength={PERSON_NAME_MAX}
        value={name}
        {...check.field('name', setName)}
      />
      <PasswordField
        isNew
        label={t('door.password')}
        maxLength={PASSWORD_MAX}
        value={password}
        {...check.field('password', setPassword)}
        helper={t('door.passwordRule', { count })}
      />
      <Failure of={join.failure} />
      <Button submits size="lg" fullWidth loading={join.isOut}>
        {t('door.join')}
      </Button>
    </DoorPage>
  );
}

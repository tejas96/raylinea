'use client';
import type { Me } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { Button, PageHead, SettingRow, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import { useMoment, useOverPage } from '../../shared';
import { DeleteAccount } from './DeleteAccount';
import { LoginPanel } from './LoginPanel';
import { PasswordPanel } from './PasswordPanel';

type Open = 'email' | 'phone' | 'password' | null;

/** How a person gets in: their addresses and their password. */
export function LoginPart({ me }: { me: Me }) {
  const t = useT();
  const format = useFormat();
  const [open, setOpen] = useState<Open>(null);
  const { email, phoneE164 } = me.person;
  const close = () => setOpen(null);
  return (
    <div>
      <PageHead title={t('me.login')} lead={t('me.loginWhat')} />
      <SettingRow name={t('me.email')} about={email ?? t('me.none')}>
        <ChangeButton of={t('me.email')} onPress={() => setOpen('email')} />
      </SettingRow>
      <SettingRow
        name={t('me.phone')}
        about={phoneE164 === null ? t('me.none') : format.phone(phoneE164)}
      >
        <ChangeButton of={t('me.phone')} onPress={() => setOpen('phone')} />
      </SettingRow>
      <SettingRow name={t('me.password')} about={t('me.passwordWhat')}>
        <ChangeButton of={t('me.password')} onPress={() => setOpen('password')} />
      </SettingRow>
      {me.member?.isOwner === true ? <RecoveryRow madeAt={me.person.recoveryMadeAt} /> : null}
      <div className="pt-(--sp-12)">
        <DeleteAccount />
      </div>
      <LoginPanel
        key={`${email} ${phoneE164}`}
        me={me}
        open={open === 'password' ? null : open}
        onClose={close}
      />
      <PasswordPanel open={open === 'password'} onClose={close} />
    </div>
  );
}

/** Nobody in a company can open the login of its owner: the owner keeps a code for that day. */
function RecoveryRow({ madeAt }: { madeAt: string | null }) {
  const t = useT();
  const { dayOf } = useMoment();
  const { open } = useOverPage('recovery');
  const about =
    madeAt === null ? t('me.recoveryNone') : t('me.recoveryMade', { day: dayOf(madeAt, 'inText') });
  return (
    <SettingRow name={t('me.recovery')} about={about}>
      <Button size="sm" variant="secondary" onClick={open}>
        {madeAt === null ? t('me.recoveryMake') : t('me.recoveryNew')}
      </Button>
    </SettingRow>
  );
}

/** Three buttons say "Change", so a screen reader also hears what each one changes. */
function ChangeButton({ of, onPress }: { of: string; onPress: () => void }) {
  const t = useT();
  return (
    <Button
      size="sm"
      variant="secondary"
      spokenName={t('me.changeOf', { name: of })}
      onClick={onPress}
    >
      {t('me.change')}
    </Button>
  );
}

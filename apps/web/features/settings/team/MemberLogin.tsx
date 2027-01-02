'use client';
import type { Member, SecretLink } from '@raylinea/contracts';
import { useMemberActs, useMemberDevices } from '@raylinea/data/react';
import { PASSWORD_MIN } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, Dialog, PasswordField, SettingRow, Text, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { DeviceRow, FormPanel, useCheck, useRefusal } from '../../shared';
import { SendLink } from './SendLink';

/** How a person gets in again who cannot, and where they are signed in. */
export function MemberLogin({ member }: { member: Member }) {
  const t = useT();
  const say = useRefusal();
  const toast = useToast();
  const { makeResetLink } = useMemberActs();
  const [secret, setSecret] = useState<SecretLink | null>(null);
  const [isSetting, setSetting] = useState(false);
  const { id, name } = member;
  const make = async (): Promise<void> => {
    const answer = await makeResetLink.run(id);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind === 'done') setSecret(answer.output);
  };
  return (
    <section aria-label={t('me.login')}>
      <Text as="h2" variant="heading">
        {t('me.login')}
      </Text>
      <SettingRow name={t('team.forgotten')} about={t('team.forgottenWhat', { name })}>
        <Button size="sm" variant="ghost" onClick={() => setSetting(true)}>
          {t('team.passwordSet')}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          loading={makeResetLink.pending}
          onClick={() => void make()}
        >
          {t('team.resetMake')}
        </Button>
      </SettingRow>
      <Devices id={id} name={name} />
      <Dialog
        open={secret !== null}
        onClose={() => setSecret(null)}
        title={t('team.linkFor', { name })}
      >
        {secret === null ? null : <SendLink use="reset" to={member} secret={secret} />}
      </Dialog>
      <PasswordPanel id={id} name={name} open={isSetting} onClose={() => setSetting(false)} />
    </section>
  );
}

interface PersonProps {
  readonly id: string;
  readonly name: string;
}

function Devices({ id, name }: PersonProps) {
  const t = useT();
  const say = useRefusal();
  const toast = useToast();
  const devices = useMemberDevices(id);
  const { signOut, signOutDevice } = useMemberActs();
  const all = devices.kind === 'ready' ? devices.value : [];
  const told = async (run: () => ReturnType<typeof signOut.run>): Promise<void> => {
    const answer = await run();
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind === 'done')
      toast.say({ tone: 'success', title: t('team.isSignedOut', { name }) });
  };
  if (all.length === 0) return <SettingRow name={t('me.devices')} about={t('team.noDevices')} />;
  return (
    <>
      {all.map((device) => (
        <DeviceRow
          key={device.id}
          device={device}
          isOut={signOutDevice.pendingFor(device.id)}
          onOut={() => void told(() => signOutDevice.run({ id, deviceId: device.id }))}
        />
      ))}
      <div className="pt-(--sp-4)">
        <Button
          size="sm"
          variant="secondary"
          tone="danger"
          loading={signOut.pending}
          onClick={() => void told(() => signOut.run(id))}
        >
          {t('me.everywhere')}
        </Button>
      </div>
    </>
  );
}

/** A password for the first time in: the person chooses their own as they sign in with it. */
function PasswordPanel({
  id,
  name,
  open,
  onClose,
}: PersonProps & { open: boolean; onClose: () => void }) {
  const t = useT();
  const toast = useToast();
  const { setPassword } = useMemberActs();
  const check = useCheck<'password'>();
  const [password, type] = useState('');
  const close = () => {
    type('');
    setPassword.clear();
    onClose();
  };
  const send = async (): Promise<void> => {
    const isShort = password.length < PASSWORD_MIN;
    const error = isShort ? t('door.passwordRule', { count: PASSWORD_MIN }) : null;
    if (!check.passes([['password', error]])) return;
    const answer = await setPassword.run({ id, password });
    if (answer.kind !== 'done') return;
    close();
    toast.say({ tone: 'success', title: t('team.passwordIsSet', { name }) });
  };
  return (
    <FormPanel
      open={open}
      title={t('team.passwordFor', { name })}
      act={t('team.passwordSet')}
      isDirty={password !== ''}
      isOut={setPassword.pending}
      failure={setPassword.failure}
      onSend={() => void send()}
      onClose={close}
    >
      <Text color="secondary">{t('team.passwordWhat', { name })}</Text>
      <Text color="secondary">{t('team.otherCompanies', { name })}</Text>
      <PasswordField
        label={t('team.passwordTemporary')}
        value={password}
        isNew
        {...check.field('password', type, true)}
      />
    </FormPanel>
  );
}

'use client';
import type { Member } from '@raylinea/contracts';
import { useHandOverOwnership, useKnownMe, useMemberActs } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, PasswordField, SettingRow, Text, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, useCheck, useRefusal } from '../../shared';
import { SwitchOff } from './SwitchOff';

/** The end of a person's access, its return, and the company in other hands. */
export function MemberAccess({ member }: { member: Member }) {
  const t = useT();
  const say = useRefusal();
  const toast = useToast();
  const isOwner = useKnownMe()?.member?.isOwner === true;
  const { switchOn } = useMemberActs();
  const [over, setOver] = useState<'off' | 'owner' | null>(null);
  const { id, name, isOn } = member;
  const letIn = async (): Promise<void> => {
    const answer = await switchOn.run(id);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind === 'done')
      toast.say({ tone: 'success', title: t('team.isOnAgain', { name }) });
  };
  return (
    <section aria-label={t('team.access')}>
      <Text as="h2" variant="heading">
        {t('team.access')}
      </Text>
      {isOn && isOwner ? (
        <SettingRow name={t('team.handOver')} about={t('team.handOverWhat', { name })}>
          <Button
            size="sm"
            variant="secondary"
            spokenName={t('team.handOver')}
            onClick={() => setOver('owner')}
          >
            {t('team.handOverAct')}
          </Button>
        </SettingRow>
      ) : null}
      {isOn ? (
        <SettingRow name={t('team.switchOff')} about={t('team.switchOffWhat')}>
          <Button
            size="sm"
            variant="secondary"
            tone="danger"
            spokenName={t('team.switchOff')}
            onClick={() => setOver('off')}
          >
            {t('team.switchOffAct')}
          </Button>
        </SettingRow>
      ) : (
        <SettingRow name={t('team.switchOn')} about={t('team.switchOnWhat')}>
          <Button
            size="sm"
            variant="secondary"
            loading={switchOn.pending}
            onClick={() => void letIn()}
          >
            {t('team.switchOnAct')}
          </Button>
        </SettingRow>
      )}
      <SwitchOff member={member} open={over === 'off'} onClose={() => setOver(null)} />
      <HandOver member={member} open={over === 'owner'} onClose={() => setOver(null)} />
    </section>
  );
}

interface HandOverProps {
  readonly member: Member;
  readonly open: boolean;
  readonly onClose: () => void;
}

/** The company gets another owner. The password says that it is the owner who does it. */
function HandOver({ member, open, onClose }: HandOverProps) {
  const t = useT();
  const toast = useToast();
  const handOver = useHandOverOwnership();
  const check = useCheck<'password'>();
  const [password, setPassword] = useState('');
  const { id, name } = member;
  const close = () => {
    setPassword('');
    handOver.clear();
    onClose();
  };
  const send = async (): Promise<void> => {
    const error = password === '' ? t('door.passwordMissing') : null;
    if (!check.passes([['password', error]])) return;
    const answer = await handOver.run({ memberId: id, password });
    if (answer.kind !== 'done') return;
    close();
    toast.say({ tone: 'success', title: t('team.ownerIs', { name }) });
  };
  return (
    <FormPanel
      open={open}
      title={t('team.handOverTo', { name })}
      act={t('team.handOver')}
      isDirty={password !== ''}
      isOut={handOver.pending}
      failure={handOver.failure}
      onSend={() => void send()}
      onClose={close}
    >
      <Text color="secondary">{t('team.handOverAll', { name })}</Text>
      <PasswordField
        label={t('me.passwordCheck')}
        value={password}
        {...check.field('password', setPassword, true)}
      />
    </FormPanel>
  );
}

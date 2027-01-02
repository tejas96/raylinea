'use client';
import type { Invitation, SecretLink } from '@raylinea/contracts';
import { useInvitationActs, useInvitations } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, ConfirmDialog, Dialog, Menu, SettingRow, Text, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { useMoment, useRefusal, useRoleName } from '../../shared';
import { SendLink } from './SendLink';

/** Who was asked and has not come yet. A link is shown once, so another one is made to send it again. */
export function Invitations() {
  const t = useT();
  const read = useInvitations();
  const invitations = read.kind === 'ready' ? read.value : [];
  const [sent, setSent] = useState<{ invitation: Invitation; secret: SecretLink } | null>(null);
  if (invitations.length === 0) return null;
  return (
    <section aria-label={t('team.invited')}>
      <Text as="h2" variant="heading">
        {t('team.invited')}
      </Text>
      {invitations.map((invitation) => (
        <InvitationRow key={invitation.id} invitation={invitation} onSent={setSent} />
      ))}
      <Dialog
        open={sent !== null}
        onClose={() => setSent(null)}
        title={t('team.linkFor', { name: sent?.invitation.name ?? '' })}
      >
        {sent === null ? null : <SendLink use="invite" to={sent.invitation} secret={sent.secret} />}
      </Dialog>
    </section>
  );
}

interface InvitationRowProps {
  readonly invitation: Invitation;
  readonly onSent: (sent: { invitation: Invitation; secret: SecretLink }) => void;
}

function InvitationRow({ invitation, onSent }: InvitationRowProps) {
  const t = useT();
  const { dayOf, momentOf } = useMoment();
  const roleName = useRoleName();
  const say = useRefusal();
  const toast = useToast();
  const { renew, revoke } = useInvitationActs();
  const [isAsking, setAsking] = useState(false);
  const { id, name, role, sentAt, expiresAt, isExpired } = invitation;
  const values = { role: roleName(role), when: momentOf(sentAt, 'inText') };
  const again = async (): Promise<void> => {
    const answer = await renew.run(id);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind === 'done') onSent(answer.output);
  };
  const takeBack = async (): Promise<void> => {
    const answer = await revoke.run(id);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind === 'done')
      toast.say({ tone: 'success', title: t('team.inviteGone', { name }) });
  };
  return (
    <SettingRow
      name={name}
      about={
        isExpired
          ? t('team.inviteOver', values)
          : t('team.inviteOpen', { ...values, day: dayOf(expiresAt, 'inText') })
      }
    >
      <Button
        size="sm"
        variant="secondary"
        spokenName={t('team.linkFor', { name })}
        loading={renew.pendingFor(id)}
        // One that has run out works for nobody, so nothing is lost with it.
        onClick={() => (isExpired ? void again() : setAsking(true))}
      >
        {t('team.newLink')}
      </Button>
      <ConfirmDialog
        open={isAsking}
        title={t('team.newLinkAsk', { name })}
        body={t('team.newLinkWhat', { name, when: momentOf(sentAt, 'inText') })}
        confirm={t('team.newLink')}
        cancel={t('save.cancel')}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          void again();
        }}
      />
      <Menu
        label={t('list.acts', { name })}
        items={[
          {
            key: 'revoke',
            label: t('team.takeBack'),
            destructive: true,
            onSelect: () => void takeBack(),
          },
        ]}
      />
    </SettingRow>
  );
}

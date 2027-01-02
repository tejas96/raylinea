'use client';
import type { InviteRequest, SentInvitation } from '@raylinea/contracts';
import { useInvitationActs } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, Text, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import { StepFoot } from '../../home';
import { copyWhenIn, FormPanel, useCopy, useGo, useOpening } from '../../shared';
import { InviteFields } from './InviteFields';
import { SendLink } from './SendLink';
import { type InviteTyped, useInviteForm } from './use-invite-form';

type Done =
  | { readonly kind: 'link'; readonly sent: SentInvitation; readonly isCopied: boolean }
  | { readonly kind: 'password'; readonly id: string; readonly typed: InviteTyped };

const requestOf = ({ name, roleId, email, phone }: InviteTyped): InviteRequest => ({
  name,
  roleId,
  ...(email === '' ? {} : { email }),
  ...(phone === '' ? {} : { phoneE164: phone }),
});

/** A new person: one press makes the link and copies it, or puts them in with a password to start with. */
export function InvitePanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const form = useInviteForm();
  const { invite, add } = useInvitationActs();
  const [done, setDone] = useState<Done | null>(null);
  const isLink = form.way === 'link';
  const { clear, pending, failure } = isLink ? invite : add;
  const again = () => {
    setDone(null);
    form.clear();
    clear();
  };
  useOpening(open, () => {
    setDone(null);
    form.clear();
  });
  const makeLink = async (): Promise<void> => {
    const answer = invite.run(requestOf(form.whole));
    const link = answer.then((made) => {
      if (made.kind !== 'done') throw new Error('no link');
      return made.output.secret.link;
    });
    const isCopied = await copyWhenIn(link);
    const made = await answer;
    if (made.kind === 'done') setDone({ kind: 'link', sent: made.output, isCopied });
  };
  const putIn = async (): Promise<void> => {
    const typed = form.whole;
    const answer = await add.run({ ...requestOf(typed), password: typed.password });
    if (answer.kind === 'done') setDone({ kind: 'password', id: answer.output.id, typed });
  };
  const send = () => {
    if (form.passes()) void (isLink ? makeLink() : putIn());
  };
  const close = () => {
    onClose();
    again();
  };
  const title = () => {
    if (done === null) return t('team.invite');
    return done.kind === 'link'
      ? t('team.linkFor', { name: done.sent.invitation.name })
      : t('team.isAdded', { name: done.typed.name });
  };
  const act = () => {
    if (done !== null) return t('team.inviteAnother');
    return isLink ? t('team.inviteMake') : t('team.addNow');
  };
  return (
    <FormPanel
      open={open}
      title={title()}
      act={act()}
      isDirty={done === null && form.isDirty}
      isOver={done !== null}
      isOut={pending}
      failure={failure}
      onSend={done === null ? send : again}
      onClose={close}
    >
      {done === null ? <InviteFields form={form} /> : null}
      {done?.kind === 'link' ? (
        <SendLink
          use="invite"
          to={done.sent.invitation}
          secret={done.sent.secret}
          isCopied={done.isCopied}
        />
      ) : null}
      {done?.kind === 'password' ? <Added of={done} onClose={close} /> : null}
      {done === null ? null : <StepFoot step="team.invite" isOver />}
    </FormPanel>
  );
}

/** What to tell the new person: nothing goes out by itself, and the password is shown here only once. */
function Added({
  of: { id, typed },
  onClose,
}: {
  of: Extract<Done, { kind: 'password' }>;
  onClose: () => void;
}) {
  const t = useT();
  const go = useGo();
  const copy = useCopy();
  const format = useFormat();
  const { name, email, phone, password } = typed;
  const login = email === '' ? format.phone(phone) : email;
  const words = t('team.addedMessage', { name, login, password, address: location.origin });
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <Text>{t('team.addedWhat', { name })}</Text>
      <div className="rounded-md bg-muted px-(--sp-4) py-(--sp-3) text-sm select-all [overflow-wrap:anywhere]">
        {words}
      </div>
      <div className="flex flex-wrap gap-(--sp-2)">
        <Button size="sm" onClick={() => copy(words)}>
          {t('copy.act')}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            onClose();
            go(`/settings/team/${id}`);
          }}
        >
          {t('team.openPerson', { name })}
        </Button>
      </div>
    </div>
  );
}

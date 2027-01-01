'use client';
import { useForgot } from '@raylinea/data/react';
import { RESET_LINK_LIFE_MS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, TextAct } from '@raylinea/ui';
import { useState } from 'react';
import { AppLink, Failure, isCode, useCheck } from '../../shared';
import { DoorPage } from '../DoorPage';
import { LoginField } from '../login/LoginField';
import { useLogin } from '../login/use-login';

const HOUR_MS = 3_600_000;
interface Sent {
  readonly login: string;
  readonly isMailed: boolean;
}

export function Forgot() {
  const [sent, setSent] = useState<Sent | null>(null);
  return sent === null ? (
    <ForgotForm onSent={setSent} />
  ) : (
    <LinkSent sent={sent} onAgain={() => setSent(null)} />
  );
}

function ForgotForm({ onSent }: { onSent: (sent: Sent) => void }) {
  const t = useT();
  const login = useLogin();
  const forgot = useForgot();
  const check = useCheck<'login'>();
  const send = async (): Promise<void> => {
    const answer = await forgot.run(login.sent);
    if (answer.kind === 'done') onSent({ login: login.typed, isMailed: answer.output.isMailSet });
    if (answer.kind !== 'failed' || !isCode(answer.error, 'VALIDATION_FAILED')) return;
    forgot.clear();
    check.passes([['login', t('door.loginUnread')]]);
  };
  return (
    <DoorPage
      title={t('door.forgot')}
      lead={t('door.forgotWhat')}
      onSend={() => {
        const isEmpty = login.sent.login === '';
        if (check.passes([['login', isEmpty ? t('door.loginMissing') : null]])) void send();
      }}
      other={<AppLink href="/sign-in">{t('door.backToSignIn')}</AppLink>}
    >
      <LoginField of={login} {...check.field('login', login.setTyped, true)} />
      <Failure of={forgot.failure} />
      <Button submits size="lg" fullWidth loading={forgot.pending}>
        {t('door.sendLink')}
      </Button>
    </DoorPage>
  );
}

/** It never says whether there is such an account: anybody can type any address here. */
function LinkSent({ sent, onAgain }: { sent: Sent; onAgain: () => void }) {
  const t = useT();
  const { login, isMailed } = sent;
  return (
    <DoorPage
      title={isMailed ? t('door.linkSent') : t('door.linkNotSent')}
      lead={
        isMailed
          ? t('door.linkSentTo', { login, hours: RESET_LINK_LIFE_MS / HOUR_MS })
          : t('door.linkNotSentWhy')
      }
      other={
        <span className="flex flex-wrap gap-x-(--sp-6) gap-y-(--sp-2)">
          <AppLink href="/sign-in">{t('door.backToSignIn')}</AppLink>
          {isMailed ? <TextAct onPress={onAgain}>{t('door.sendAgain')}</TextAct> : null}
        </span>
      }
    />
  );
}

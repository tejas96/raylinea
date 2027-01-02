'use client';
import type { SignInHelp } from '@raylinea/contracts';
import { useForgot, useSignInHelp } from '@raylinea/data/react';
import { RESET_LINK_LIFE_MS } from '@raylinea/domain';
import { useRich, useT } from '@raylinea/i18n/react';
import { Button, Text, TextAct, TextLink } from '@raylinea/ui';
import { useState } from 'react';
import { AppLink, Failure, isCode, useCheck } from '../../shared';
import { DoorPage } from '../DoorPage';
import { DoorRead } from '../DoorRead';
import { LoginField } from '../login/LoginField';
import { useLogin } from '../login/use-login';

const HOUR_MS = 3_600_000;

/** What happens is said before anybody types: a mail, or a word to the team where no mail goes out. */
export function Forgot() {
  const help = useSignInHelp();
  const [sent, setSent] = useState<string | null>(null);
  return (
    <DoorRead read={help}>
      {(value) =>
        sent === null ? (
          <ForgotForm help={value} onSent={setSent} />
        ) : (
          <Asked help={value} login={sent} onAgain={() => setSent(null)} />
        )
      }
    </DoorRead>
  );
}

interface ForgotFormProps {
  readonly help: SignInHelp;
  readonly onSent: (login: string) => void;
}

function ForgotForm({ help, onSent }: ForgotFormProps) {
  const t = useT();
  const login = useLogin();
  const forgot = useForgot();
  const check = useCheck<'login'>();
  const { isMailSet } = help;
  const send = async (): Promise<void> => {
    const answer = await forgot.run(login.sent);
    if (answer.kind === 'done') onSent(login.typed);
    if (answer.kind !== 'failed' || !isCode(answer.error, 'VALIDATION_FAILED')) return;
    forgot.clear();
    check.passes([['login', t('door.loginUnread')]]);
  };
  return (
    <DoorPage
      title={t('door.forgot')}
      lead={isMailSet ? t('door.forgotWhat') : t('door.forgotByTeam')}
      onSend={() => {
        const isEmpty = login.sent.login === '';
        if (check.passes([['login', isEmpty ? t('door.loginMissing') : null]])) void send();
      }}
      other={<AppLink href="/sign-in">{t('door.backToSignIn')}</AppLink>}
    >
      <LoginField of={login} {...check.field('login', login.setTyped, true)} />
      <Failure of={forgot.failure} />
      <Button submits size="lg" fullWidth loading={forgot.pending}>
        {isMailSet ? t('door.sendLink') : t('door.tellTeam')}
      </Button>
      <OwnerHelp help={help} />
    </DoorPage>
  );
}

interface AskedProps {
  readonly help: SignInHelp;
  readonly login: string;
  readonly onAgain: () => void;
}

/** It never says whether there is such an account: anybody can type any address here. */
function Asked({ help, login, onAgain }: AskedProps) {
  const t = useT();
  const { isMailSet } = help;
  return (
    <DoorPage
      title={isMailSet ? t('door.linkSent') : t('door.teamTold')}
      lead={
        isMailSet
          ? t('door.linkSentTo', { login, hours: RESET_LINK_LIFE_MS / HOUR_MS })
          : t('door.teamToldWhat', { login })
      }
      other={
        <span className="flex flex-wrap gap-x-(--sp-6) gap-y-(--sp-2)">
          <AppLink href="/sign-in">{t('door.backToSignIn')}</AppLink>
          <TextAct onPress={onAgain}>{t('door.sendAgain')}</TextAct>
        </span>
      }
    >
      <OwnerHelp help={help} />
    </DoorPage>
  );
}

/** Nobody in the company opens the login of its owner, so an owner without a mail writes to us. */
function OwnerHelp({ help: { isMailSet, supportEmail } }: { help: SignInHelp }) {
  const rich = useRich();
  if (isMailSet || supportEmail === null) return null;
  return (
    <Text color="secondary">
      {rich('door.ownerHelp', {
        email: supportEmail,
        link: (words) => <TextLink href={`mailto:${supportEmail}`}>{words}</TextLink>,
      })}
    </Text>
  );
}

'use client';
import { useReset, useResetLink } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { AppLink, isCode, useGo } from '../../shared';
import { DoorPage } from '../DoorPage';
import { DoorRead } from '../DoorRead';
import { useHash } from '../use-hash';
import { NewPasswordForm } from './NewPasswordForm';

/** The page that a link from a mail opens. */
export function Reset() {
  const token = useHash();
  if (token === null) return null;
  return token === '' ? <LinkOver /> : <Opened key={token} token={token} />;
}

/** The link is asked first, before anybody types. */
function Opened({ token }: { token: string }) {
  const t = useT();
  const { replace } = useRouter();
  const link = useResetLink(token);
  const reset = useReset();
  const save = async (password: string): Promise<void> => {
    const answer = await reset.run({ token, password });
    if (answer.kind === 'done') replace('/sign-in?new-password');
  };
  return (
    <DoorRead read={link}>
      {(isOpen) =>
        isOpen && !isCode(reset.failure, 'LINK_OVER') ? (
          <NewPasswordForm
            title={t('door.reset')}
            isOut={reset.pending}
            failure={reset.failure}
            onSave={(password) => void save(password)}
            other={<AppLink href="/sign-in">{t('door.backToSignIn')}</AppLink>}
          />
        ) : (
          <LinkOver />
        )
      }
    </DoorRead>
  );
}

function LinkOver() {
  const t = useT();
  const go = useGo();
  return (
    <DoorPage
      title={t('door.linkOver')}
      lead={t('door.linkOverWhy')}
      other={<AppLink href="/sign-in">{t('door.backToSignIn')}</AppLink>}
    >
      <Button size="lg" fullWidth onClick={() => go('/forgot')}>
        {t('door.newLink')}
      </Button>
    </DoorPage>
  );
}

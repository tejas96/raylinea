'use client';
import { useChangePassword } from '@raylinea/data/react';
import { useRich, useT } from '@raylinea/i18n/react';
import { TextAct } from '@raylinea/ui';
import { useSignOut } from '../../shared';
import { ForPerson } from '../DoorGate';
import { NewPasswordForm } from './NewPasswordForm';

/** After a password that somebody else chose. Nothing of the company is shown until it is changed. */
export function OwnPassword() {
  const t = useT();
  const rich = useRich();
  const change = useChangePassword();
  const { signOut } = useSignOut();
  return (
    <ForPerson at="/new-password">
      {({ person }) => (
        <NewPasswordForm
          title={t('door.own')}
          lead={t('door.ownWhy')}
          isOut={change.pending}
          failure={change.failure}
          onSave={(next) => void change.run({ next })}
          other={rich('door.notYou', {
            name: person.name,
            link: (words) => <TextAct onPress={signOut}>{words}</TextAct>,
          })}
        />
      )}
    </ForPerson>
  );
}

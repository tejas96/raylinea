'use client';
import type { SignInHelp } from '@raylinea/contracts';
import { useRich, useT } from '@raylinea/i18n/react';
import { Text, TextLink } from '@raylinea/ui';

/**
 * Nobody in the company opens the login of its owner. Where no mail goes out, only who runs this
 * installation can, and the page cannot know whether the reader is an owner: it says so to everybody.
 */
export function OwnerHelp({ help: { isMailSet, supportEmail } }: { help: SignInHelp }) {
  const t = useT();
  const rich = useRich();
  if (isMailSet) return null;
  return (
    <Text color="secondary">
      {supportEmail === null
        ? t('door.ownerNoHelp')
        : rich('door.ownerHelp', {
            email: supportEmail,
            link: (words) => <TextLink href={`mailto:${supportEmail}`}>{words}</TextLink>,
          })}
    </Text>
  );
}

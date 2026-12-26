'use client';
import { useSession } from '@raylinea/data/react';
import { SHELL } from '@raylinea/i18n';
import { useLanguageChoice, useTranslate } from '@raylinea/i18n/react';
import { Button, DoorFrame, DoorLanguage, DoorTitle } from '@raylinea/ui';

/**
 * Where a signed-in person lands with no design's address in hand, until the home is built again:
 * it says so and signs them out. A design opens from its own address.
 */
export function HomeScreen() {
  const t = useTranslate();
  const { signOut } = useSession();
  const language = <DoorLanguage {...useLanguageChoice()} />;
  return (
    <DoorFrame trailing={language} identity={<DoorTitle title={t(SHELL.comingLater)} />}>
      <Button variant="secondary" size="lg" fullWidth onClick={() => void signOut()}>
        {t(SHELL.signOut)}
      </Button>
    </DoorFrame>
  );
}

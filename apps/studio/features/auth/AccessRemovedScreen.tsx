'use client';
import { useSession } from '@raylinea/data/react';
import { SHELL } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { AccessRemoved } from '@raylinea/ui';
import { useState } from 'react';

/** Said on whichever address is open, to a person whose company removed them. */
export function AccessRemovedScreen() {
  const t = useTranslate();
  const { signOut } = useSession();
  const [leaving, setLeaving] = useState(false);
  const leave = async () => {
    setLeaving(true);
    try {
      await signOut();
    } finally {
      setLeaving(false);
    }
  };
  return (
    <AccessRemoved
      title={t(SHELL.accessRemoved)}
      description={t(SHELL.nothingLost)}
      actionLabel={t(SHELL.signInWithAnother)}
      onAction={() => void leave()}
      pending={leaving}
    />
  );
}

'use client';
import { useKnownMe } from '@raylinea/data/react';
import { later, useOverPage } from '../../shared';

const RecoveryPanel = later(() => import('./RecoveryPanel').then((file) => file.RecoveryPanel));

/** The owner's recovery code over whatever page is open: the first page asks for it, and the profile has it. */
export function RecoveryOver() {
  const { isOpen, close } = useOverPage('recovery');
  const isOwner = useKnownMe()?.member?.isOwner ?? false;
  return isOwner ? <RecoveryPanel open={isOpen} onClose={close} /> : null;
}

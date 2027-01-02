'use client';
import { useAccess } from '@raylinea/data/react';
import { later, useOverPage } from '../../shared';

const InvitePanel = later(() => import('./InvitePanel').then((file) => file.InvitePanel));

/** The invite over whatever page is open: whoever asks a person in does not lose the page they are on. */
export function InviteOver() {
  const { can } = useAccess();
  const { isOpen, close } = useOverPage('invite');
  return can('team.manage') ? <InvitePanel open={isOpen} onClose={close} /> : null;
}

'use client';
import { useAccess } from '@raylinea/data/react';
import { later, useOverPage } from '../../shared';

const NewLeadPanel = later(() => import('./NewLeadPanel').then((file) => file.NewLeadPanel));

/** A new lead over whatever page is open: somebody calls, and nobody loses the page they are on. */
export function LeadOver() {
  const { sees } = useAccess();
  const { isOpen, about, close } = useOverPage('lead');
  return sees('leads') ? <NewLeadPanel open={isOpen} like={about} onClose={close} /> : null;
}

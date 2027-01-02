'use client';
import { useAccess } from '@raylinea/data/react';
import { later, useOverPage } from '../../shared';

const AddressPanel = later(() => import('./AddressPanel').then((file) => file.AddressPanel));

/** What every paper needs, over the first page: a new company does not lose its way for two fields. */
export function AddressOver() {
  const { can } = useAccess();
  const { isOpen, close } = useOverPage('address');
  return can('company.edit') ? <AddressPanel open={isOpen} onClose={close} /> : null;
}

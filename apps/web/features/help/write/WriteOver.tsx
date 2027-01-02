'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { later, useGo, useOverPage } from '../../shared';
import { HELP, WRITE } from '../places';

const WritePanel = later(() => import('./WritePanel').then((file) => file.WritePanel));

/** "Write to us" over any page. What is written speaks of the page before the help, and not of the help. */
export function WriteOver() {
  const go = useGo();
  const pathname = usePathname();
  const { isOpen, open, close } = useOverPage('write');
  const [page, setPage] = useState<string | null>(null);
  const isHelp = pathname === HELP || pathname.startsWith(`${HELP}/`);
  if (!isHelp && page !== pathname) setPage(pathname);
  const isAsked = pathname === WRITE;
  useEffect(() => {
    if (isAsked) open();
  }, [isAsked, open]);
  return (
    <WritePanel
      open={isOpen}
      page={page}
      onClose={() => {
        close();
        // The address that opened it would open it again after a reload.
        if (isAsked) go(HELP, true);
      }}
    />
  );
}

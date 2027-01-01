'use client';
import { useT } from '@raylinea/i18n/react';

/** The words on the browser's tab. React puts them in the page's head. */
export function PageTitle({ of }: { of: string }) {
  const t = useT();
  return <title>{t('shell.title', { page: of })}</title>;
}

'use client';
import type { TurnedAlong } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';

/** Rights and pages in one list, as a sentence names them: "See money, and the page Invoices". */
export function useAlongSaid(): (along: TurnedAlong) => string {
  const { t, language } = useReader();
  return ({ rights, pages }) =>
    new Intl.ListFormat(language, { type: 'conjunction' }).format([
      ...rights.map((right) => t(`right.${right}`)),
      ...pages.map((page) => t('roles.pageNamed', { page: t(`page.${page}`) })),
    ]);
}

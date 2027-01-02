'use client';
import { useT } from '@raylinea/i18n/react';
import { NextStep } from '@raylinea/ui';
import { usePathname } from 'next/navigation';
import { PageTitle, useGo } from '../../shared';
import { usePlace } from '../page/page-context';

/** The address as a person typed it: a browser writes a space as `%20`. */
function spoken(path: string): string {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

/** An address that leads to no page: said as Home says what to do, with the address that was asked for. */
export function NotFoundPage() {
  const t = useT();
  const go = useGo();
  const path = spoken(usePathname());
  const title = t('pageState.notFound');
  usePlace(title);
  return (
    <>
      <PageTitle of={title} />
      <div className="pt-(--sp-6)">
        <NextStep
          sentence={t('pageState.notFoundAt', { path })}
          note={t('pageState.notFoundWhat')}
          act={{ label: t('pageState.home'), onPress: () => go('/') }}
        />
      </div>
    </>
  );
}

'use client';
import { useT } from '@raylinea/i18n/react';
import { Button } from '@raylinea/ui';
import { PageMessage, useGo } from '../../shared';
import { usePlace } from '../page/page-context';

/** An address that leads to no page. */
export function NotFoundPage() {
  const t = useT();
  const go = useGo();
  usePlace(t('pageState.notFound'));
  return (
    <PageMessage
      glyph="map"
      title={t('pageState.notFound')}
      message={t('pageState.notFoundWhat')}
      act={<Button onClick={() => go('/')}>{t('pageState.home')}</Button>}
    />
  );
}

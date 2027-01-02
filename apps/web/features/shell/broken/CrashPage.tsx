'use client';
import { useT } from '@raylinea/i18n/react';
import { Button } from '@raylinea/ui';
import { PageMessage } from '../../shared';
import { usePlace } from '../page/page-context';

/** In place of a page that broke. The frame round it stays, so the person can go elsewhere. */
export function CrashPage({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  usePlace(t('pageState.crash'));
  return (
    <PageMessage
      glyph="alert-circle"
      title={t('pageState.crash')}
      message={t('pageState.crashWhat')}
      act={
        <span className="flex flex-wrap justify-center gap-(--sp-2)">
          <Button onClick={onRetry}>{t('common.retry')}</Button>
          <Button variant="secondary" onClick={() => location.reload()}>
            {t('shell.reload')}
          </Button>
        </span>
      }
    />
  );
}

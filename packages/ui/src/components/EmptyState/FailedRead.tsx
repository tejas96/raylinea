import { useT } from '@raylinea/i18n/react';
import { RetryButton } from '../Button/RetryButton';
import { EmptyState } from './EmptyState';
import type { FailedReadProps } from './EmptyState.types';

/** A read that failed, on the web: the `failed` scene, what happened and *Try again*. */
export function FailedRead({ title, failure, onRetry, focusAfter }: FailedReadProps) {
  const t = useT();
  return (
    <EmptyState
      scene="failed"
      title={title}
      description={failure === 'no_connection' ? t('common.checkInternet') : t('common.ourFault')}
      action={<RetryButton onRetry={onRetry} focusAfter={focusAfter} size="lg" />}
    />
  );
}

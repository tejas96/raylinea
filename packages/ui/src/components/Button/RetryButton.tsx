import { useT } from '@raylinea/i18n/react';
import { useFocusAfter } from '../../primitives/FocusAfter';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Button } from './Button';
import type { RetryButtonProps } from './Button.types';

/**
 * The one Try again every component's error state draws: `Button` secondary, so a change to the
 * secondary reaches every retry at once. Once pressed it leaves with the failed state, so focus moves
 * to `focusAfter`.
 */
export function RetryButton({ onRetry, focusAfter, size = 'md' }: RetryButtonProps) {
  const t = useT();
  const leaving = useFocusAfter(focusAfter);
  return (
    <Button
      variant="secondary"
      size={size}
      icon={<ShellGlyph name="retry" size="sm" />}
      onClick={leaving(onRetry)}
    >
      {t('common.retry')}
    </Button>
  );
}

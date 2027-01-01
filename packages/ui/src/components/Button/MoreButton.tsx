import type { TranslatedText } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import type { FocusAfter } from '../../primitives/FocusAfter';
import { useFocusAfter } from '../../primitives/FocusAfter';
import { Button } from './Button';
import type { ListMore } from './Button.types';

interface MoreButtonProps {
  more: ListMore;
  /** What it brings: *Show earlier*. */
  label: TranslatedText;
  /** What is said over it after a try that failed. */
  failedLabel: TranslatedText;
  /** It leaves with the last of them. */
  focusAfter: FocusAfter;
}

/** The way to the part of a list that is not read yet, at its end. */
export function MoreButton({ more, label, failedLabel, focusAfter }: MoreButtonProps) {
  const t = useT();
  const { onMore, loading, failed } = more;
  const leaving = useFocusAfter(focusAfter);
  return (
    <div className="grid gap-1">
      <span role="status" className="px-1 text-xs text-muted-foreground empty:hidden">
        {failed && !loading ? failedLabel : null}
      </span>
      <Button variant="ghost" size="sm" fullWidth loading={loading} onClick={leaving(onMore)}>
        {failed ? t('common.retry') : label}
      </Button>
    </div>
  );
}

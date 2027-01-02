'use client';
import { useT } from '@raylinea/i18n/react';
import { useToast } from '@raylinea/ui';
import { useCallback } from 'react';

/** Puts a value on the clipboard, and says so. A browser may refuse it: the value is then there to mark. */
export function useCopy(): (text: string) => void {
  const t = useT();
  const { say } = useToast();
  return useCallback(
    (text: string) => {
      const copied = () => say({ id: 'copy', tone: 'success', title: t('copy.done') });
      const refused = () => say({ id: 'copy', tone: 'danger', title: t('copy.refused') });
      navigator.clipboard.writeText(text).then(copied, refused);
    },
    [say, t],
  );
}

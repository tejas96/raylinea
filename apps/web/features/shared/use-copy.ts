'use client';
import { useT } from '@raylinea/i18n/react';
import { useToast } from '@raylinea/ui';
import { useCallback } from 'react';

/**
 * The same for a value that is still on its way, in the press that asked for it: a browser lets a page write
 * to the clipboard only then, and takes a promise for it. Answers whether it is there.
 */
export async function copyWhenIn(text: Promise<string>): Promise<boolean> {
  try {
    const type = 'text/plain';
    const later = text.then((value) => new Blob([value], { type }));
    await navigator.clipboard.write([new ClipboardItem({ [type]: later })]);
    return true;
  } catch {
    return false;
  }
}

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

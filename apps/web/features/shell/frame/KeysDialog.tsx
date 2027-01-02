'use client';
import { useT } from '@raylinea/i18n/react';
import { Dialog, type Shortcut, ShortcutList } from '@raylinea/ui';
import type { MenuEntry } from '../menu/entries';

interface KeysDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** What this person can make and open by a letter. */
  readonly make: readonly MenuEntry[];
  readonly pages: readonly MenuEntry[];
}

/** What the keyboard does by itself, on every page. */
export function KeysDialog({ open, onClose, make, pages }: KeysDialogProps) {
  const t = useT();
  const linesOf = (entries: readonly MenuEntry[], first: readonly string[]): Shortcut[] =>
    entries.flatMap(({ key, letter, label }) =>
      letter === undefined ? [] : [{ key, does: label(t), keys: [...first, letter.toUpperCase()] }],
    );
  return (
    <Dialog open={open} onClose={onClose} title={t('shell.keys')}>
      <ShortcutList
        shortcuts={[
          { key: 'search', does: t('shell.keySearch'), keys: ['mod', 'K'] },
          ...linesOf(make, []),
          ...linesOf(pages, ['G']),
          { key: 'keys', does: t('shell.keyKeys'), keys: ['?'] },
          { key: 'close', does: t('shell.keyClose'), keys: ['Esc'] },
        ]}
      />
    </Dialog>
  );
}

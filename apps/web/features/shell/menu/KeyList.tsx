'use client';
import { useT } from '@raylinea/i18n/react';
import { type Shortcut, ShortcutList } from '@raylinea/ui';
import type { MenuEntry } from './entries';
import { useMenu } from './use-menu';

/** What the keyboard does by itself on every page: what this person can make and open by a letter. */
export function KeyList() {
  const t = useT();
  const { make, pages } = useMenu();
  const linesOf = (entries: readonly MenuEntry[], first: readonly string[]): Shortcut[] =>
    entries.flatMap(({ key, letter, label }) =>
      letter === undefined ? [] : [{ key, does: label(t), keys: [...first, letter.toUpperCase()] }],
    );
  return (
    <ShortcutList
      shortcuts={[
        { key: 'search', does: t('shell.keySearch'), keys: ['mod', 'K'] },
        ...linesOf(make, []),
        ...linesOf(pages, ['G']),
        { key: 'help', does: t('help.title'), keys: ['?'] },
        { key: 'close', does: t('shell.keyClose'), keys: ['Esc'] },
      ]}
    />
  );
}

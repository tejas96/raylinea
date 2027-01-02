'use client';
import { useAccess, usePutAway } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { IconButton, ShellGlyph } from '@raylinea/ui';

/**
 * My to-dos from any page, in the bar: it covers nothing there. Who does not want it puts it away in their
 * own settings. A narrow bar has "+" for it.
 */
export function TodoButton({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  const { can, sees } = useAccess();
  const { isAway } = usePutAway();
  if (!can('task.use') || !sees('tasks') || isAway('taskButton')) return null;
  return (
    <div className="max-md:hidden">
      <IconButton
        variant="ghost"
        label={t('task.one')}
        onClick={onOpen}
        opener={{ 'aria-keyshortcuts': 'T' }}
      >
        <ShellGlyph name="list-todo" size="sm" tone="current" />
      </IconButton>
    </div>
  );
}

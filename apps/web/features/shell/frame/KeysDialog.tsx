'use client';
import { useT } from '@raylinea/i18n/react';
import { Dialog, ShortcutList } from '@raylinea/ui';

/** What the keyboard does by itself, on every page. */
export function KeysDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  return (
    <Dialog open={open} onClose={onClose} title={t('shell.keys')}>
      <ShortcutList
        shortcuts={[
          { key: 'search', does: t('shell.keySearch'), keys: ['mod', 'K'] },
          { key: 'keys', does: t('shell.keyKeys'), keys: ['?'] },
          { key: 'close', does: t('shell.keyClose'), keys: ['Esc'] },
        ]}
      />
    </Dialog>
  );
}

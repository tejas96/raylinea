import { useState } from 'react';
import { ShellGlyph } from '../AppShell';
import { Dialog } from '../Dialog';
import { FactRow } from '../FactRow/FactRow';
import { FactRows } from '../FactRow/FactRows';
import type { BillingDenialProps } from './BillingDenial.types';

export function BillingDenial({ denial, words, onClose }: BillingDenialProps) {
  // The last one stays drawn while the dialog moves away: `denial` is already `null` then.
  const [shown, setShown] = useState(denial);
  if (denial !== null && denial !== shown) setShown(denial);
  if (shown === null) return null;
  const { lists } = shown;
  return (
    <Dialog
      open={denial !== null}
      onClose={onClose}
      closeLabel={words.closeLabel}
      title={shown.title}
      overline={shown.overline ?? undefined}
    >
      {lists === null ? null : (
        <FactRows label={words.lists} density="expressive" form="lead">
          <FactRow
            mark={<ShellGlyph name="pause" size="sm" tone="warning" />}
            label={words.paused}
            value={lists.paused}
          />
          <FactRow
            mark={<ShellGlyph name="check" size="sm" tone="success" />}
            label={words.stillWorks}
            value={lists.stillWorks}
          />
        </FactRows>
      )}
    </Dialog>
  );
}

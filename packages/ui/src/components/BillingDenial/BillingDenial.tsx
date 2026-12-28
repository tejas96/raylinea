import { ShellGlyph } from '../AppShell';
import { EditorSurface } from '../EditorSurface/EditorSurface';
import { FactRow } from '../FactRow/FactRow';
import { FactRows } from '../FactRow/FactRows';
import type { BillingDenialProps } from './BillingDenial.types';

export function BillingDenial({ denial, words, onClose }: BillingDenialProps) {
  const lists = denial?.lists ?? null;
  return (
    <EditorSurface
      open={denial !== null}
      onClose={onClose}
      desktop="modal"
      size="auto"
      density="expressive"
      showClose
      closeLabel={words.closeLabel}
      title={denial?.title}
      overline={denial?.overline ?? undefined}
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
    </EditorSurface>
  );
}

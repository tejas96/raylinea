'use client';
import type { StudioEditing } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { ShellGlyph } from '@raylinea/ui';

/**
 * Why the Structure step changes nothing for this reader: another person
 * holds the turn, by name, or the reader may only look. `null` for an editor, or while the page opens.
 */
export function steelLookSaid(editing: StudioEditing, words: StudioCanvasWords): string | null {
  if (editing.kind !== 'view-only') return null;
  return editing.editor === null ? words.steel.lookOnly : words.editingNow(editing.editor.name);
}

/**
 * The line at the top while the reader may only look, on a phone across its width: said at once, never
 * behind a tap on the head's eye. The bar then has no blue button and a picked part no acts.
 */
export function StudioSteelLookLine({
  here,
  editing,
  words,
}: {
  /** The Structure step is in hand. */
  here: boolean;
  editing: StudioEditing;
  words: StudioCanvasWords;
}) {
  const said = steelLookSaid(editing, words);
  if (!here || said === null) return null;
  const turn = editing.kind === 'view-only' && editing.editor !== null;
  return (
    <p className="hg-studio-glass hg-walks-top" role="status">
      <ShellGlyph name={turn ? 'people' : 'info'} size="md" tone="current" />
      <span>{said}</span>
    </p>
  );
}

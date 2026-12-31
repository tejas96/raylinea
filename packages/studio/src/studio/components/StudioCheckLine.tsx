'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { Button, ShellGlyph } from '@raylinea/ui';

/**
 * A sheet's line that asks a look, with the one act that settles it (D3): the warning mark, the
 * words, and the act's button for an editor. A reader, whose `act` is `null`, sees the line alone.
 */
export function StudioCheckLine({
  line,
  act,
}: {
  line: TranslatedText;
  act: { readonly label: TranslatedText; readonly onPress: () => void } | null;
}) {
  return (
    <p className="hg-sheet-check hg-map-far" role="status">
      <ShellGlyph name="alert-triangle" size="sm" tone="current" />
      <span className="hg-map-far-words">{line}</span>
      {act === null ? null : (
        <Button variant="secondary" size="sm" onClick={act.onPress}>
          {act.label}
        </Button>
      )}
    </p>
  );
}

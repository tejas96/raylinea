'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph, useFormat } from '@raylinea/ui';

/**
 * Roofs: the stack of roofs, once one stands, with their count on its corner
 * in the accent, as the 3D switch's dot. While a roof waits to be checked, a small amber dot sits
 * on its other corner, as on that roof's row. A tap opens Roofs; a second tap closes it.
 */
export function StudioRoofsButton({
  studio,
  count,
  waiting,
  words,
}: {
  studio: Pick<StudioScreen, 'panel' | 'moves'>;
  /** The roofs standing, and those waiting to be checked: numbers, so a height moving elsewhere
   * never draws the button again. */
  count: number;
  waiting: number;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const { panel, moves } = studio;
  return (
    <span className="hg-studio-roofs-button">
      <IconButton
        label={words.roofsCount(count, waiting)}
        pressed={panel.open === 'roofs' || panel.open === 'picker'}
        onClick={moves.tapRoofs}
      >
        <ShellGlyph name="layers" size="md" />
      </IconButton>
      <span className="hg-studio-roofs-count" aria-hidden>
        {format.number(count)}
      </span>
      {waiting > 0 ? <span className="hg-studio-roofs-waits" aria-hidden /> : null}
    </span>
  );
}

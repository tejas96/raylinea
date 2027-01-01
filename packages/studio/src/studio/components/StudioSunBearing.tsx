'use client';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { ShellGlyph } from '@raylinea/ui';
import { useMoving } from './StudioMoving';

/**
 * Where the sun stands, under the compass at the head's end (board frame 2): two short lines, one
 * centred under the other — its direction, then its height — with no background, by the owner's
 * word; a close dark edge round the letters keeps them clear on a bright sky and on a dark scan. It
 * comes with the time strip and goes with it.
 */
export function StudioSunBearing({ words }: { words: StudioCanvasWords }) {
  const { sunBar } = useMoving();
  if (sunBar === null || sunBar.view === null) return null;
  const { view, playing } = sunBar;
  const { stands } = view;
  // Spoken when the sun settles, never on every frame of a play.
  return (
    <span className="hg-sun-stands" role={playing ? undefined : 'status'}>
      <span className="hg-sun-stands-at">
        <ShellGlyph name="sun" size="sm" tone="current" />
        {stands === null ? words.sunBelow : words.sunStandsAt(stands.azimuthDegrees, stands.point)}
      </span>
      {stands === null ? null : <span>{words.sunStandsUp(stands.upDegrees)}</span>}
    </span>
  );
}

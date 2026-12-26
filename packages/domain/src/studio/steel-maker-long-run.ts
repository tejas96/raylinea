import type { SteelFrame } from './steel';
import type { SteelNote } from './steel-maker';
import { pitchOf, type SteelBand } from './steel-maker-input';

/**
 * A run of bars from `x0` to `x1` along a band's table past the frame's longest run before a heat
 * gap: offered as the fewest rows no longer than it, near one length, each cut at the gap between two
 * panels. `null` where it is no longer.
 */
export function longRunOf(
  frame: Pick<SteelFrame, 'runM'>,
  band: Pick<SteelBand, 'x' | 'size' | 'gapM'>,
  x0: number,
  x1: number,
): SteelNote | null {
  if (x1 - x0 <= frame.runM.metres) return null;
  const pitch = pitchOf(band);
  const first = Math.round((x0 - band.x) / pitch);
  const panels = Math.round((x1 - band.x + band.gapM) / pitch) - first;
  // The bars pass the end panels, on each piece as on the whole run.
  const past = x1 - x0 - (panels * pitch - band.gapM);
  const most = Math.max(1, Math.floor((frame.runM.metres - past + band.gapM) / pitch + 1e-9));
  const pieces = Math.ceil(panels / most);
  const cuts = Array.from({ length: pieces - 1 }, (_, i) => {
    const before = first + Math.round(((i + 1) * panels) / pieces);
    return band.x + before * pitch - band.gapM / 2;
  });
  return cuts.length === 0 ? null : { kind: 'run_long', cuts };
}

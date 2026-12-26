'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { SunShadeFar } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { type FocusAfter, landFocusOn, useFormat } from '@raylinea/ui';
import { StudioCheckLine } from './StudioCheckLine';

/**
 * The one line that says the height map stands far above or below a roof (D3): the map's height
 * there and how far off it is, with the way to take it. Its shade, its sun chart and its Sunlight
 * are worked at the height it stands, so each says this wherever it is read. A reader sees the
 * line alone. "Use" takes the line away with its own button: focus then lands on `after`, the
 * heading of the part that held it.
 */
export function StudioMapHeightFar({
  studio,
  far,
  words,
  after,
}: {
  studio: StudioScreen;
  far: SunShadeFar;
  words: StudioCanvasWords;
  after: FocusAfter;
}) {
  const format = useFormat();
  const height = (metres: number) => format.roofHeight(metres, studio.units);
  const use = {
    label: words.siteUseMapHeight(height(far.mapM)),
    onPress: () => {
      // The line and this button go with the doubt: focus is put on the heading first, so it is
      // never lost, and stays in the part the person is in.
      after.current?.focus();
      studio.moves.takeMapHeight(far.roof);
      landFocusOn(after);
    },
  };
  return (
    <StudioCheckLine
      line={words.siteFit(far.line, height(far.mapM), height(Math.abs(far.byM)))}
      act={studio.editing.kind === 'editor' ? use : null}
    />
  );
}

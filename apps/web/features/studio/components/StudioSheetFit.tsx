'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { RoofSheetView } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { FocusAfter } from '@raylinea/ui';
import { StudioCheckLine } from './StudioCheckLine';
import { StudioMapHeightFar } from './StudioMapHeightFar';

/**
 * The roof sheet's one line on the height map: where its
 * read was unclear, and while the height view is on, how far the map sits above or below the
 * roof at the height in hand — with the amber dot, as every line that asks a look does.
 */
export function StudioSheetFit({
  studio,
  sheet,
  words,
}: {
  studio: StudioScreen;
  sheet: RoofSheetView;
  words: StudioCanvasWords;
}) {
  if (!sheet.hasHeight) return null;
  // The map far from the roof as it stands is said at the sheet's head (`SheetMapFar`), not twice.
  if (studio.sunShadeFar?.roof === sheet.roof) return null;
  const fit = studio.site.fitOf(sheet.roof, sheet.height.metres);
  if (fit === null || fit.line !== 'unclear') return null;
  return (
    <p className="hg-sheet-check" data-fit={fit.line}>
      <span className="hg-sheet-dot" aria-hidden="true" />
      {words.siteFit(fit.line)}
    </p>
  );
}

/**
 * Where the map stands far above or below the roof as it stands (D3), or the roof stands off the
 * map's building: said first, on the roof's sheet's top edge, where an open row never pushes it
 * out of sight — with the way to take the map's height, or Match a corner for an editor, from any
 * view, which takes the top. It stands over the sheet, never in it: it comes after a − or + is
 * kept, and in the sheet it pushed the next press's − and + from under the finger. By the height
 * kept, so a slide in hand never adds the line under the finger.
 */
export function SheetMapFar({
  studio,
  sheet,
  words,
  after,
}: {
  studio: StudioScreen;
  sheet: RoofSheetView;
  words: StudioCanvasWords;
  /** The sheet's heading: where focus lands once "Use" has taken the line away. */
  after: FocusAfter;
}) {
  const card = sheetCardOf(studio, sheet);
  const far = studio.sunShadeFar;
  if (card === null) return null;
  const { lineUp, moves } = studio;
  const match = lineUp.mayLineUp ? { label: words.lineUpMatch, onPress: moves.matchCorner } : null;
  return (
    // On the sheet's top edge, over the map: the camera's room counts it as the foot's (`use-chrome-room.ts`).
    <div className="hg-studio-glass hg-roof-sheet-far" data-over-foot>
      {card === 'off' || far === null ? (
        <StudioCheckLine line={words.siteFit('off')} act={match} />
      ) : (
        <StudioMapHeightFar studio={studio} far={far} words={words} after={after} />
      )}
    </div>
  );
}

/**
 * The line standing on the roof's sheet's top edge: the map far from the roof as it stands, or the
 * roof off the map's building; `null` with none. The camera's room counts it as the foot's.
 */
export function sheetCardOf(
  studio: StudioScreen,
  sheet: Pick<RoofSheetView, 'roof' | 'hasHeight' | 'height'>,
): 'far' | 'off' | null {
  if (studio.sunShadeFar?.roof === sheet.roof) return 'far';
  const off = sheet.hasHeight && studio.site.fitOf(sheet.roof, sheet.height.metres)?.line === 'off';
  return off ? 'off' : null;
}

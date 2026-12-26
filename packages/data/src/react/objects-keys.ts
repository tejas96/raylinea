import type { ObjectsScreen } from './objects-screen-view';

/**
 * What Enter does in the Objects step: the main act of what is in hand —
 * Rows' Place, Mirror's or Best spot's Place, the slim pill's Place for a kind waiting, a found
 * thing's Keep (Go to Roof for a stair room); `null` with none, or for a reader.
 */
export function objectsEnterOf(
  screen: Pick<ObjectsScreen, 'state' | 'picked' | 'preview' | 'aimed' | 'moves'>,
  editable: boolean,
): (() => void) | null {
  const { state, picked, moves } = screen;
  if (!editable) return null;
  if (state.panel === 'rows') return screen.preview.canPlace ? moves.placeRows : null;
  const job = state.job?.kind;
  if (job === 'mirror' || job === 'best')
    return screen.preview.canPlace ? moves.placePreview : null;
  if (job === 'placing') return screen.aimed ? moves.placeHere : null;
  if (state.panel !== null || picked?.found !== true) return null;
  return picked.roofPart ? moves.toRoof : moves.keepFound;
}

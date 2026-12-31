import type { RowInScene, RowMoves } from '@raylinea/data/react';
import type { MeasurementSystem, ModelPoint } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { ThemePalette } from '@raylinea/theme';
import type { RefObject } from 'react';
import type { MarkBox } from './row-handle-place';

/** What every mark round the row in hand is drawn from, and the layer it stands in. */

/** In the top view everything lies on the map, this much over the panels. */
const FLAT_UP_M = 0.07;
/** The marks stand over one another as they stand in the model, in a layer of their own. */
const MARK_Z: [number, number] = [2, 0];
/** Into that layer. The library asks for a ref that always holds a node: it reads it once a mark is drawn. */
export const inLayer = (layer: RowMarksFacts['layer']) => ({
  portal: layer as RefObject<HTMLElement>,
  zIndexRange: MARK_Z,
});

export interface RowMarksFacts {
  readonly hand: RowInScene;
  readonly flat: boolean;
  readonly palette: ThemePalette;
  readonly units: MeasurementSystem;
  readonly words: StudioCanvasWords['panel'];
  readonly moves: RowMoves;
  /** The page's layer over the roof's own lines, which the marks are drawn into. */
  readonly layer: RefObject<HTMLDivElement | null>;
  /** Filled with where the handles and the words about the rows stand: the other marks keep clear of them. */
  readonly wordsAt: RefObject<readonly MarkBox[]>;
}

export const placed = (at: ModelPoint, flat: boolean): [number, number, number] => [
  at.east,
  flat ? FLAT_UP_M : at.up,
  -at.north,
];

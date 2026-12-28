import type { ListRowProps } from './ListRow.types';

/** The leading tile's side: 40 in the expressive row, 32 in the dense one. */
export function leadingTileSize(density: NonNullable<ListRowProps['density']>): number {
  return density === 'expressive' ? 40 : 32;
}

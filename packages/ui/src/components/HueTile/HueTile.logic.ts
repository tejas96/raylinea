import type { ShellGlyphSize } from '../AppShell/AppShell.types';
import type { HueTileSize } from './HueTile.types';

/** The glyph's side in each tile: small on a group head, large on a hero or a sheet's moment. */
export const HUE_TILE_GLYPH: Readonly<Record<HueTileSize, ShellGlyphSize>> = {
  24: 'sm',
  32: 'md',
  34: 'md',
  36: 'md',
  40: 'md',
  44: 'md',
  48: 'lg',
  56: 'xl',
};

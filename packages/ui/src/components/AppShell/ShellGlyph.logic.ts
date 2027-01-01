import type { ShellGlyphSize } from './AppShell.types';

/** Each size in px (`size-3` … `size-8`). */
export const GLYPH_SIZE: Record<ShellGlyphSize, number> = {
  xs: 12,
  dense: 14,
  sm: 16,
  nav: 18,
  md: 20,
  lg: 24,
  xl: 32,
};

/** Lucide's own stroke, on its 24 box, at every size: one weight across the product. */
export const GLYPH_STROKE = 2;

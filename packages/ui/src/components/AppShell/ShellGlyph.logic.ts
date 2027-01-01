import type { ShellGlyphSize } from './AppShell.types';

/** Each size in px (`size-3` … `size-8`). */
export const GLYPH_SIZE: Record<ShellGlyphSize, number> = {
  xs: 12,
  dense: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
};

/** On Lucide's 24 box, at every size: a line as light as the words beside it. */
export const GLYPH_STROKE = 1.6;

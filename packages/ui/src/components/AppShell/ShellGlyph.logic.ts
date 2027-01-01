import type { ShellGlyphSize } from './AppShell.types';
import type { ShellGlyphName } from './ShellGlyph.icons';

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

/** These point along the line of reading, so they turn where words run from right to left. */
export const GLYPH_TURNS: ReadonlySet<ShellGlyphName> = new Set([
  'arrow-right',
  'arrow-up-right',
  'chevron-left',
  'chevron-right',
  'list-bullet',
  'list-number',
  'redo',
  'send',
  'sidebar',
  'undo',
]);

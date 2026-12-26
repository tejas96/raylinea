import type { ShellGlyphName } from '../AppShell/AppShell.types';
import type { CategoryHue } from '../Avatar/Avatar.types';

/**
 * **The record's kind, as a tile before its name**: the
 * glyph on the hue's iris wash, the rule `Avatar` and `Badge` already draw a kind with. The table
 * draws the tile — its size, radius and tint — so a caller names the kind and never a colour.
 */
export interface DataTableLeading {
  glyph: ShellGlyphName;
  hue: CategoryHue;
}

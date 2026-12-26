import type { ReactNode } from 'react';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';
import type { EmptySceneName } from '../EmptyScene/EmptyScene.types';

/**
 * The centred form of a blocked surface that has room — a map, a comparison, a sheet: a mark in a
 * tinted disc, a title, a sentence and one act. `warning` is the error form and its act the retry;
 * the neutral form is `empty`. `unavailable` is `UnavailableNote`'s `region`, never this.
 */
export interface StateRegionProps {
  tone?: 'warning';
  /** The neutral form's mark — what the surface would have shown. The warning form draws the alert. */
  glyph: ShellGlyphName;
  /** A calm line drawing in place of the mark (`EmptyScene`): a place with nothing in it yet. */
  scene?: EmptySceneName;
  title?: ReactNode;
  message?: ReactNode;
  /** The retry on the warning form, or the first act on the neutral one — or both. */
  action?: ReactNode;
}

import type { ShellGlyphName } from './ShellGlyph.icons';

/** What a message is about: a thing to know, done, to look at, or wrong. */
export type MessageTone = 'info' | 'success' | 'warning' | 'danger';

/** Each tone's own shape, so what a message is about is never colour alone. */
export const TONE_GLYPH: Record<MessageTone, ShellGlyphName> = {
  info: 'info',
  success: 'circle-check',
  warning: 'alert-triangle',
  danger: 'alert-circle',
};

/** The shape's ink, where the words beside it keep the page's own. */
export const TONE_INK: Record<MessageTone, string> = {
  info: 'text-info',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-destructive',
};

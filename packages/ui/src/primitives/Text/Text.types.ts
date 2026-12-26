import type { ReactNode } from 'react';

/**
 * The type scale. `hero`, `display`, `figure` and `h1` are set in Newsreader, the display face:
 * `hero` the one figure a screen is about (smaller on a phone), `display` the large page title,
 * `figure` a hero's secondary numbers. `overline` is the 11px/600/uppercase/0.08em signature —
 * the one sanctioned appearance below the 12px floor. `mono` is body-sm in Geist Mono, for figures
 * and identifiers in lists. The three `field-` variants are a field's label, typed value and helper
 * or error line, at the field sizes (`--fs-field-*`).
 */
export type TextVariant =
  | 'hero'
  | 'figure'
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'body-lg'
  | 'body'
  | 'body-sm'
  | 'caption'
  | 'overline'
  | 'mono'
  | 'field-label'
  | 'field-value'
  | 'field-helper';

/**
 * Text colour roles. The semantic entries resolve to the `-text` partner tokens — the only
 * semantic colours allowed to set words (contrast floor, packages/theme colors).
 */
export type TextColor =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'disabled'
  | 'inverse'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export type TextAlign = 'start' | 'center' | 'end';

export interface TextProps {
  /** The words. Required — a Text with nothing to say is a layout bug, not a default. */
  children: ReactNode;
  variant?: TextVariant;
  color?: TextColor;
  align?: TextAlign;
  /**
   * BCP-47 tag, when THIS text is in a different language from the page around it. A screen reader
   * running in English speaks मराठी under English pronunciation rules, and the product's own
   * language picker names every language in its own words — so any list whose items are not all in
   * the page's language needs this. Omit it and the text inherits the document, which is right
   * everywhere else. Sets `lang`.
   */
  lang?: string;
  /**
   * ANNOUNCE this text when it appears, rather than only describing it. For a refusal that happens
   * under the user's finger — a gate that jumps you to an already-failing field leaves it off,
   * because a screen reader that shouts every field on arrival tells you nothing.
   * Sets `role="alert"`.
   */
  live?: boolean;
  /**
   * Keep the words on ONE line, cut with an ellipsis at the end — for a NAME a bar has one line
   * for, like the company's in the phone's top bar. Never translated copy: a
   * translation that fits in English clips in Hindi and Marathi.
   * Sets `white-space: nowrap` with `text-overflow: ellipsis`.
   */
  oneLine?: boolean;
  /**
   * Keep the words to TWO lines, cut with an ellipsis — for a record's own NAME a title holds,
   * which a person may type at any length (a lead's). Never translated copy, as `oneLine`.
   * Sets a two-line clamp.
   */
  twoLines?: boolean;
  /** The variant at the bold weight — a name that must stand out in a line of its own size. */
  bold?: boolean;
}

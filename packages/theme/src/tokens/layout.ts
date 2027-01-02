/** Spacing, layout, radius and elevation. Every px value a component sets comes from here. */
export const SPACING = {
  'sp-1': 4,
  'sp-2': 8,
  'sp-3': 12,
  'sp-4': 16,
  'sp-6': 24,
  'sp-12': 48,
  'sp-16': 64,
} as const;

/**
 * Layout sizes, for a mouse. A safe-area inset is never a token: CSS reads
 * `env(safe-area-inset-*)`.
 */
export const LAYOUT = {
  'screen-pad-narrow': 20,
  'screen-pad-desktop': 32,
  /** The side menu open, and folded to its icons; one of its rows; the bar over a page. */
  'sidebar-w': 248,
  'sidebar-w-folded': 56,
  'nav-row-h': 32,
  'header-h': 56,
  /** The three heights of whatever a person presses or types in: a button, a field, a select. */
  'control-h-sm': 32,
  'control-h-md': 38,
  'control-h-lg': 42,
  /** A chip, and a badge or a tag. */
  'chip-h': 28,
  'badge-h': 22,
  /** The window's steps: to a wide page, to the one with the side menu, and to one with room for two columns beside it. */
  'bp-tablet': 768,
  'bp-desktop': 968,
  'bp-wide': 1280,
  /** The widest a page's content, and a line of fields on it, may be. */
  'page-w': 1200,
  'form-max': 480,
  /** The widest a dialog, the search, a form's panel and a panel with columns in it may be. */
  'dialog-w': 448,
  'palette-w': 576,
  'panel-w': 560,
  'panel-w-wide': 896,
  /** The least room a press takes, whatever is drawn inside it. */
  'touch-min': 36,
} as const;

/** The same sizes under a finger, which needs 44 px: the web writes them for a coarse pointer. */
export const LAYOUT_TOUCH = {
  'control-h-sm': 44,
  'control-h-md': 44,
  'control-h-lg': 48,
  'touch-min': 44,
  'nav-row-h': 44,
} as const satisfies Partial<Record<keyof typeof LAYOUT, number>>;

/**
 * What stands over what: the bar over a page, the skip link, a dialog or panel, a float it opens, and
 * the short word on what was just done, which is read over all of them.
 */
export const LAYER = {
  'z-bar': 20,
  'z-skip': 30,
  'z-over': 60,
  'z-float': 70,
  'z-toast': 80,
} as const;

/** Corners, one per job, each rounder than the part it holds. */
export const RADIUS = {
  /** A mark inside a mark. */
  'r-2xs': 4,
  /** A checkbox, a key's cap. */
  'r-xs': 5,
  /** A small press with no box of its own: a link, a back. */
  'r-sm': 8,
  /** A part inside a control or a card: a side menu's line, a day, a glyph's tile. */
  'r-md': 10,
  /** The page's own card, in the frame. */
  'r-page': 12,
  /** Every control a person presses or types in, a menu's option, a tip. */
  'r-control': 14,
  /** A card, a table, and a float that opens from a control. */
  'r-card': 20,
  /** What covers the page: a dialog, a sheet. */
  'r-panel': 24,
} as const;

export interface Shadow {
  readonly x: number;
  readonly y: number;
  readonly blur: number;
  readonly spread: number;
  /** An rgb triple and its opacity. */
  readonly rgb: readonly [number, number, number];
  readonly opacity: number;
}

/** At rest (a button, the page's card), lifted (a thumb, a tip), and over the page (a menu, a dialog). */
export type ElevationLevel = 'e1' | 'e2' | 'e3';

const black = [0, 0, 0] as const;
const white = [255, 255, 255] as const;

/** Light: a hairline holds a part's edge, and a shadow only says how far it floats. */
export const ELEVATION_LIGHT: Readonly<Record<ElevationLevel, readonly Shadow[]>> = {
  e1: [{ x: 0, y: 1, blur: 2, spread: 0, rgb: black, opacity: 0.04 }],
  e2: [
    { x: 0, y: 8, blur: 24, spread: -8, rgb: black, opacity: 0.1 },
    { x: 0, y: 1, blur: 3, spread: 0, rgb: black, opacity: 0.035 },
  ],
  e3: [
    { x: 0, y: 16, blur: 36, spread: -10, rgb: black, opacity: 0.16 },
    { x: 0, y: 2, blur: 6, spread: -2, rgb: black, opacity: 0.05 },
  ],
};

/** Dark: surfaces lift by tone, so shadows are deeper, and what floats has a faint light edge. */
export const ELEVATION_DARK: Readonly<Record<ElevationLevel, readonly Shadow[]>> = {
  e1: [{ x: 0, y: 1, blur: 2, spread: 0, rgb: black, opacity: 0.24 }],
  e2: [{ x: 0, y: 10, blur: 28, spread: -8, rgb: black, opacity: 0.45 }],
  e3: [
    { x: 0, y: 18, blur: 44, spread: -10, rgb: black, opacity: 0.6 },
    { x: 0, y: 0, blur: 0, spread: 1, rgb: white, opacity: 0.04 },
  ],
};

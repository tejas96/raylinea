/** Spacing, layout, radius and elevation. Every px value a component sets comes from here. */
export const SPACING = {
  'sp-0': 0,
  'sp-0-5': 2,
  'sp-1': 4,
  'sp-1-5': 6,
  'sp-2': 8,
  'sp-3': 12,
  'sp-4': 16,
  'sp-5': 20,
  'sp-6': 24,
  'sp-8': 32,
  'sp-10': 40,
  'sp-12': 48,
  'sp-16': 64,
  'sp-20': 80,
  'sp-24': 96,
} as const;

/**
 * Layout sizes, for a mouse. A safe-area inset is never a token: CSS reads
 * `env(safe-area-inset-*)`.
 */
export const LAYOUT = {
  'screen-pad-mobile': 20,
  'screen-pad-desktop': 32,
  /** The side menu open, and folded to its icons; one of its rows; the bar over a page. */
  'sidebar-w': 240,
  'sidebar-w-folded': 64,
  'nav-row-h': 36,
  'header-h': 64,
  'topbar-h-mobile': 56,
  /** The three heights of whatever a person presses or types in: a button, a field, a select. */
  'control-h-sm': 32,
  'control-h-md': 36,
  'control-h-lg': 40,
  /** A chip, a status, and a badge or a tag. */
  'chip-h': 28,
  'status-h': 24,
  'badge-h': 22,
  'section-gap': 24,
  'tile-pad': 16,
  'content-max': 1160,
  'bp-desktop': 968,
  /** A wide window lower than this: a tall card stands beside the picture, not at its foot. */
  'bp-low': 704,
  'form-max': 480,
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
 * The 3D studio's chrome over its canvas: its tools, the edge and gap round
 * them, the picture's thumb, the height of a tag on the picture, and its foot's note — a bar whose
 * mark, act, chips and × are pieces. Every part is drawn as small as it still reads, so the 3D
 * view keeps the screen, and smaller again on a phone; the tap area stays `touch-min`. Every studio
 * part reads these, never a size of its own.
 */
export const STUDIO_CHROME = {
  desk: {
    'studio-tool': 36,
    'studio-glyph': 18,
    'studio-edge': 12,
    'studio-gap': 8,
    'studio-thumb': 28,
    'studio-tag-h': 20,
    'studio-bar': 32,
    'studio-piece': 24,
  },
  phone: {
    'studio-tool': 32,
    'studio-glyph': 16,
    'studio-edge': 8,
    'studio-gap': 6,
    'studio-thumb': 24,
    'studio-tag-h': 20,
    'studio-bar': 32,
    'studio-piece': 24,
  },
} as const satisfies Record<'desk' | 'phone', Record<string, number>>;

/** Corners, one per job, each rounder than the part it holds. */
export const RADIUS = {
  /** A mark inside a mark. */
  'r-2xs': 4,
  /** A checkbox, a key's cap. */
  'r-xs': 6,
  /** A badge, a tag, a status. */
  'r-sm': 8,
  /** A part inside a control or a card: a list's option, a glyph's tile; and a tip. */
  'r-md': 10,
  /** Every control a person presses or types in. */
  'r-control': 14,
  /** A card, a table, and a float that opens from a control. */
  'r-card': 16,
  /** What covers the page: a dialog, a sheet. */
  'r-panel': 20,
  /** A dot, a handle, a count, a face, a line's end; and a chip, but for a `pick`. */
  'r-pill': 999,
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

export type ElevationLevel = 'e1' | 'e2' | 'e3' | 'e4' | 'e5';

const ink = [9, 9, 11] as const;
const black = [0, 0, 0] as const;

/**
 * Light: a hairline holds a part's edge, and a shadow only says how far it floats — a control or a
 * card barely (`e1`), a part over the picture (`e2`, `e3`), a menu (`e4`), a dialog (`e5`).
 */
export const ELEVATION_LIGHT: Readonly<Record<ElevationLevel, readonly Shadow[]>> = {
  e1: [{ x: 0, y: 1, blur: 2, spread: 0, rgb: ink, opacity: 0.05 }],
  e2: [
    { x: 0, y: 1, blur: 3, spread: 0, rgb: ink, opacity: 0.08 },
    { x: 0, y: 4, blur: 12, spread: -4, rgb: ink, opacity: 0.1 },
  ],
  e3: [
    { x: 0, y: 2, blur: 4, spread: -1, rgb: ink, opacity: 0.07 },
    { x: 0, y: 10, blur: 24, spread: -8, rgb: ink, opacity: 0.16 },
  ],
  e4: [
    { x: 0, y: 4, blur: 8, spread: -2, rgb: ink, opacity: 0.07 },
    { x: 0, y: 16, blur: 32, spread: -8, rgb: ink, opacity: 0.18 },
  ],
  e5: [
    { x: 0, y: 8, blur: 16, spread: -4, rgb: ink, opacity: 0.08 },
    { x: 0, y: 24, blur: 56, spread: -12, rgb: ink, opacity: 0.26 },
  ],
};

/** Dark: surfaces lift by tone, so shadows are deeper and black. */
export const ELEVATION_DARK: Readonly<Record<ElevationLevel, readonly Shadow[]>> = {
  e1: [{ x: 0, y: 1, blur: 2, spread: 0, rgb: black, opacity: 0.4 }],
  e2: [
    { x: 0, y: 1, blur: 3, spread: 0, rgb: black, opacity: 0.4 },
    { x: 0, y: 4, blur: 12, spread: -4, rgb: black, opacity: 0.5 },
  ],
  e3: [
    { x: 0, y: 2, blur: 4, spread: -1, rgb: black, opacity: 0.4 },
    { x: 0, y: 10, blur: 24, spread: -8, rgb: black, opacity: 0.6 },
  ],
  e4: [{ x: 0, y: 16, blur: 32, spread: -8, rgb: black, opacity: 0.7 }],
  e5: [{ x: 0, y: 24, blur: 56, spread: -12, rgb: black, opacity: 0.8 }],
};

/** Paper geometry: A4 and Letter at 96 dpi, and the reading floor of 12 pt. */
export const PRINT = {
  'page-w-a4': 794,
  'page-h-a4': 1123,
  'page-w-letter': 816,
  'page-h-letter': 1056,
  'page-margin': 48,
  'page-margin-tight': 32,
  'sheet-gap': 24,
  'sheet-radius': 4,
} as const;

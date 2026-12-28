/**
 * Two faces: Geist for every title and hero figure, Inter for every other word and number. Neither
 * carries Devanagari, so both stacks name Noto Sans Devanagari, and Hindi and Marathi read as
 * designed. Each face closes the other's stack for the letters and symbols it lacks (Inter draws no
 * → or ≥, Geist no Greek). A browser falls back per character.
 */
export const FONT_STACKS = {
  display: ['Geist', 'Noto Sans Devanagari', 'Inter', 'system-ui', 'sans-serif'],
  sans: ['Inter', 'Noto Sans Devanagari', 'Geist', 'system-ui', 'sans-serif'],
} as const;

export type FontStack = keyof typeof FONT_STACKS;

/** The bundled faces: each a variable face, split by `unicodeRange` where the source is. */
export const BUNDLED_FACES = [
  { family: 'Geist', web: [{ file: 'Geist[wght].woff2' }] },
  {
    family: 'Inter',
    web: [
      {
        file: 'Inter-latin[wght].woff2',
        unicodeRange:
          'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
      },
      {
        file: 'Inter-latin-ext[wght].woff2',
        unicodeRange:
          'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF',
      },
      {
        file: 'Inter-vietnamese[wght].woff2',
        unicodeRange:
          'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',
      },
      {
        file: 'Inter-greek[wght].woff2',
        unicodeRange: 'U+0370-0377,U+037A-037F,U+0384-038A,U+038C,U+038E-03A1,U+03A3-03FF',
      },
      {
        file: 'Inter-greek-ext[wght].woff2',
        unicodeRange: 'U+1F00-1FFF',
      },
      {
        file: 'Inter-cyrillic[wght].woff2',
        unicodeRange: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
      },
      {
        file: 'Inter-cyrillic-ext[wght].woff2',
        unicodeRange: 'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F',
      },
    ],
  },
  {
    family: 'Noto Sans Devanagari',
    web: [{ file: 'NotoSansDevanagari[wght].woff2' }],
  },
] as const satisfies readonly {
  family: string;
  web: readonly { file: string; unicodeRange?: string }[];
}[];

/** `display` is a page title's and a hero figure's weight; a card's title takes `semibold`. */
export const WEIGHTS = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  display: 500,
} as const;

/** The weights the display face sets: a title and a hero figure never go lighter or heavier. */
export const DISPLAY_WEIGHTS = [500, 600] as const;

export interface TypeRole {
  readonly size: number;
  readonly lineHeight: number;
  /** In em. */
  readonly tracking: number;
}

/**
 * The type scale. `hero` is the one figure a screen is about; `display` the large page title;
 * `display-phone` the page title on a phone; `figure` a hero's secondary numbers; `label` a field's label; `card-head` a card's own title; `cover` / `cover-wide` the title written on a cover picture,
 * phone and desktop; `card-title` a card's own heading on the customer's page. Line heights leave room for matras and conjuncts.
 */
export const TYPE_ROLES = {
  hero: { size: 72, lineHeight: 76, tracking: -0.03 },
  'hero-phone': { size: 46, lineHeight: 52, tracking: -0.03 },
  display: { size: 40, lineHeight: 44, tracking: -0.015 },
  'display-phone': { size: 28, lineHeight: 34, tracking: -0.01 },
  cover: { size: 36, lineHeight: 42, tracking: -0.02 },
  'cover-wide': { size: 52, lineHeight: 58, tracking: -0.02 },
  'card-title': { size: 24, lineHeight: 30, tracking: -0.01 },
  figure: { size: 28, lineHeight: 34, tracking: -0.01 },
  h1: { size: 32, lineHeight: 38, tracking: -0.015 },
  h2: { size: 20, lineHeight: 28, tracking: -0.01 },
  h3: { size: 17, lineHeight: 24, tracking: -0.005 },
  h4: { size: 15, lineHeight: 22, tracking: 0 },
  'body-lg': { size: 17, lineHeight: 26, tracking: 0 },
  body: { size: 15, lineHeight: 22, tracking: 0 },
  'body-sm': { size: 13, lineHeight: 20, tracking: 0 },
  caption: { size: 12, lineHeight: 16, tracking: 0 },
  label: { size: 12, lineHeight: 16, tracking: 0.02 },
  'card-head': { size: 16, lineHeight: 24, tracking: -0.005 },
  overline: { size: 11, lineHeight: 16, tracking: 0.08 },
  button: { size: 15, lineHeight: 20, tracking: -0.005 },
  table: { size: 13, lineHeight: 19, tracking: 0 },
} as const satisfies Record<string, TypeRole>;

export type TypeRoleName = keyof typeof TYPE_ROLES;

/**
 * The document's own type scale: a proposal page, a print surface and the document preview draw at
 * a sheet's size, not the screen's, and take a role from here — never a screen role and never a
 * number. Paper's reading floor is `doc-fs-small` (10.5pt). Web: `var(--doc-fs-<role>)`; phone:
 * `theme.type.document['doc-fs-<role>']`.
 */
export const DOCUMENT_TYPE = {
  /** A page's head and foot, a label, a legend row, title-block metadata. */
  'doc-fs-small': 14,
  /** Reading copy: the body of a proposal, a term, a table cell. */
  'doc-fs': 16,
  /** A lead paragraph, a part's brand, a step's title. */
  'doc-fs-lead': 18,
  /** A money figure a customer looks for first; a fact's value. */
  'doc-fs-figure': 22,
  /** A cover's line under its title. */
  'doc-fs-subtitle': 24,
  /** A sheet's own name in its title block. */
  'doc-fs-heading': 26,
  /** A block's headline figure, a closing word. */
  'doc-fs-stat': 30,
  /** A page's title. */
  'doc-fs-title': 44,
  /** The one figure a page is about. */
  'doc-fs-hero': 64,
  /** The cover's title. */
  'doc-fs-cover': 84,
} as const;

export type DocumentTypeRole = keyof typeof DOCUMENT_TYPE;

/**
 * The document preview draws an A4 page at its 480 px design width: the document's own scale times
 * this (480 / 794), so the preview is the page made smaller, never a scale of its own.
 */
export const DOCUMENT_PREVIEW_SCALE = 480 / 794;

/** The three sizes every field shares: its label, its value, its helper or error line. */
export const FIELD_TYPE = { label: 12, value: 15, helper: 12 } as const;

/**
 * A field's value under a touch pointer on the web: a phone browser zooms the page into any field
 * whose words are smaller than 16 px, and leaves it zoomed after.
 */
export const FIELD_VALUE_TOUCH = 16;

/**
 * The brand's light: green → teal → blue, and a deep ocean. Used exactly in gradients and glows; the
 * interface colours in `colors.ts` derive from them with contrast measured. The gradient is spent
 * once per screen — a hero's top line, a progress fill. The logo is not drawn in them.
 */
export const BRAND = {
  green: '#56BD39',
  teal: '#21998C',
  blue: '#0078B9',
  ocean: '#035A82',
} as const;

/** The brand gradient as stops, for the phone's SVG gradients and the web's `--gradient-brand`. */
export const BRAND_GRADIENT_STOPS = [
  { offset: 0, color: BRAND.green },
  { offset: 0.5, color: BRAND.teal },
  { offset: 1, color: BRAND.blue },
] as const;

const NAVY = '#0D1C3B';
const WHITE = '#FFFFFF';

/** One colour in light and dark: the logo's sun, and the app icon's square with the line drawn on it. */
const LOGO_FIXED = { 'logo-sun': '#FF6C03', 'logo-tile': NAVY, 'on-logo-tile': WHITE } as const;

/** The logo's colours: its line and name are navy on light and white in the dark. */
export const LOGO_LIGHT = { 'logo-ink': NAVY, ...LOGO_FIXED } as const;
export const LOGO_DARK = { 'logo-ink': WHITE, ...LOGO_FIXED } as const;
export const LOGO_TOKENS = ['logo-ink', 'logo-sun', 'logo-tile', 'on-logo-tile'] as const;

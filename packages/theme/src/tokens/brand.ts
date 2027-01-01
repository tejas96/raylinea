const NAVY = '#0D1C3B';
const WHITE = '#FFFFFF';
const SUN = '#FF6C03';

/** The logo's colours: its line and name are navy on light and white in the dark; its sun is one colour. */
export const LOGO_LIGHT = { 'logo-ink': NAVY, 'logo-sun': SUN } as const;
export const LOGO_DARK = { 'logo-ink': WHITE, 'logo-sun': SUN } as const;
export const LOGO_TOKENS = ['logo-ink', 'logo-sun'] as const;

/** A plant that makes power, and nothing else. Not the logo's: on each light ground a reader must see it. */
export const SUN_LIGHT = { sun: '#F06000' } as const;
export const SUN_DARK = { sun: SUN } as const;
export const SUN_TOKENS = ['sun'] as const;

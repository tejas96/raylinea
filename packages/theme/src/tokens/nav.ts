/**
 * The side menu, dark in every mode: its ground and edge, a line's words at rest, a group's name, the
 * line under the pointer, and the line in view with the bar at its start. Joined to the palettes in
 * `colors.ts`.
 */
export const NAV_TOKENS = [
  'nav',
  'nav-line',
  'on-nav',
  'on-nav-quiet',
  'nav-hover',
  'nav-active',
  'on-nav-active',
  'nav-active-mark',
] as const;

type NavPalette = Readonly<Record<(typeof NAV_TOKENS)[number], string>>;

export const NAV_LIGHT: NavPalette = {
  nav: '#101012',
  'nav-line': '#27272A',
  'on-nav': '#B4B4BB',
  'on-nav-quiet': '#8E8E97',
  'nav-hover': '#1C1C1F',
  'nav-active': '#28282C',
  'on-nav-active': '#FAFAFA',
  'nav-active-mark': '#FAFAFA',
};

/** Deeper than the dark page, so the menu still stands apart from it. */
export const NAV_DARK: NavPalette = {
  nav: '#070708',
  'nav-line': '#232326',
  'on-nav': '#B0B0B8',
  'on-nav-quiet': '#8E8E97',
  'nav-hover': '#18181B',
  'nav-active': '#27272A',
  'on-nav-active': '#FAFAFA',
  'nav-active-mark': '#FAFAFA',
};

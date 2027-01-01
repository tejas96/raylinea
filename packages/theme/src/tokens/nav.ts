/**
 * The side menu, and the grey it and the page's card stand on: its short lines, a line's words at rest,
 * a group's name, the company's name and the line under the pointer. The line in view is the main
 * colour's (`main-colour.ts`). Joined to the palettes in `colors.ts`.
 */
export const NAV_TOKENS = [
  'nav',
  'nav-line',
  'on-nav',
  'on-nav-quiet',
  'on-nav-strong',
  'nav-hover',
  // A company's own logo is drawn for paper, so its tile is white in the dark too.
  'nav-logo-tile',
] as const;

type NavPalette = Readonly<Record<(typeof NAV_TOKENS)[number], string>>;

export const NAV_LIGHT: NavPalette = {
  nav: '#F7F7F7',
  'nav-line': '#ECECEC',
  'on-nav': '#525252',
  'on-nav-quiet': '#696969',
  'on-nav-strong': '#171717',
  'nav-hover': '#EFEFEF',
  'nav-logo-tile': '#FFFFFF',
};

export const NAV_DARK: NavPalette = {
  nav: '#0E0E0F',
  'nav-line': '#252526',
  'on-nav': '#B4B4B4',
  'on-nav-quiet': '#959595',
  'on-nav-strong': '#EBEBEB',
  'nav-hover': '#19191A',
  'nav-logo-tile': '#FFFFFF',
};

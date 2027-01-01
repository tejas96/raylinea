/**
 * The main colour: graphite, near-black on light and near-white in the dark. It is every colour that
 * would change with another main colour, and nothing else. Status, links, focus and charts keep their
 * own colours beside it. Joined to the palettes in `colors.ts`.
 */
export const MAIN_TOKENS = [
  // Words and marks of what is chosen, and its tint.
  'accent',
  'accent-subtle',
  // The fill of the main act and of a switch, a box or a day that is on, and the words on that fill.
  'action-primary',
  'action-primary-hover',
  'action-primary-pressed',
  'on-action',
  // The side menu's line in view.
  'nav-active',
  'on-nav-active',
] as const;

type MainColour = Readonly<Record<(typeof MAIN_TOKENS)[number], string>>;

export const GRAPHITE_LIGHT: MainColour = {
  accent: '#1F1F1F',
  'accent-subtle': '#EDEDED',
  'action-primary': '#1D1D1D',
  'action-primary-hover': '#353535',
  'action-primary-pressed': '#424242',
  'on-action': '#FFFFFF',
  'nav-active': '#E3E3E3',
  'on-nav-active': '#171717',
};

/** It turns round: a light fill carries dark words. */
export const GRAPHITE_DARK: MainColour = {
  accent: '#E1E1E1',
  'accent-subtle': '#272727',
  'action-primary': '#E8E8E8',
  'action-primary-hover': '#D1D1D1',
  'action-primary-pressed': '#BEBEBE',
  'on-action': '#141414',
  'nav-active': '#232324',
  'on-nav-active': '#EBEBEB',
};

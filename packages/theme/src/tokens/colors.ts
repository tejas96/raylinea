/**
 * Every colour, as data, in light and dark. A name is declared once in `COLOR_TOKENS`; each palette
 * is a `Record` over it, so a palette missing a name does not compile.
 *
 * Text tokens clear WCAG AA (4.5:1) on every surface they land on; marks clear 3:1. The pairs and
 * their floors are `contrast.ts`, measured in every mode by `build.ts`.
 */
import { LOGO_DARK, LOGO_LIGHT, LOGO_TOKENS, SUN_DARK, SUN_LIGHT, SUN_TOKENS } from './brand';
import { MAIN_COLOUR_START, MAIN_COLOURS, MAIN_TOKENS } from './main-colour';
import { NAV_DARK, NAV_LIGHT, NAV_TOKENS } from './nav';
export const COLOR_TOKENS = [
  // A page outside the frame, a well in it (a track, a box that is off), a card, a field.
  'canvas',
  'canvas-sunken',
  'surface',
  'surface-form',
  'fill',
  'fill-hover',
  // A raised control on a well: the segmented thumb. White in light; in dark a step lighter than
  // the well it rides on, which is itself lighter than the page.
  'surface-raised',
  // What opens over the page: a menu, a list, a dialog. In dark a step lighter than a card.
  'surface-float',
  'line-soft',
  'line-strong',
  // The edge of a button. In light its shadow helps; a shadow is not seen in dark.
  'line-control',
  'scrim',
  // Words.
  'text-primary',
  'text-secondary',
  'text-tertiary',
  'text-disabled',
  'text-inverse',
  'mark-subtle',
  // The ink tag: a tooltip.
  'ink',
  'on-ink',
  // The side menu (`nav.ts`).
  ...NAV_TOKENS,
  // The logo (`brand.ts`).
  ...LOGO_TOKENS,
  ...SUN_TOKENS,
  // The main colour (`main-colour.ts`).
  ...MAIN_TOKENS,
  // Blue, where a person looks for it: a link, and the ring of what the keyboard is on.
  'link',
  'link-hover',
  'focus-ring',
  // The red a person presses, and the words on it. In dark it is deeper than `danger`, which is too
  // light to carry white.
  'action-danger',
  'action-danger-hover',
  'on-danger',
  // Status: the plain token is the MARK, -bg its tint, -text the words.
  'success',
  'success-bg',
  'success-text',
  'warning',
  'warning-bg',
  'warning-text',
  'danger',
  'danger-bg',
  'danger-text',
  'info',
  'info-bg',
  'info-text',
  'neutral',
  'neutral-bg',
  'neutral-text',
  // Category hues: who or what a thing is (a person, a rate basis), never status.
  'hue-ocean-bg',
  'hue-ocean-text',
  'hue-teal-bg',
  'hue-teal-text',
  'hue-plum-bg',
  'hue-plum-text',
  // Charts: the bars, what stands beside them to compare with, and the grid. Never text.
  'chart',
  'chart-beside',
  'chart-gridline',
] as const;

export type ColorToken = (typeof COLOR_TOKENS)[number];
export type ThemePalette = Readonly<Record<ColorToken, string>>;
export type ColorScheme = 'light' | 'dark';

export const LIGHT: ThemePalette = {
  canvas: '#FCFCFC',
  'canvas-sunken': '#F6F6F6',
  surface: '#FFFFFF',
  'surface-form': '#FCFCFC',
  fill: '#F6F6F6',
  'fill-hover': '#F1F1F1',
  'surface-raised': '#FFFFFF',
  'surface-float': '#FFFFFF',
  'line-soft': '#ECECEC',
  'line-strong': '#D7D7D7',
  'line-control': '#ECECEC',
  scrim: 'rgba(5,5,5,0.22)',
  'text-primary': '#171717',
  'text-secondary': '#525252',
  'text-tertiary': '#696969',
  'text-disabled': '#A4A4A4',
  'text-inverse': '#FFFFFF',
  'mark-subtle': '#808080',
  ink: '#171717',
  'on-ink': '#FCFCFC',
  ...NAV_LIGHT,
  ...LOGO_LIGHT,
  ...SUN_LIGHT,
  ...MAIN_COLOURS[MAIN_COLOUR_START].light,
  link: '#0F67E0',
  'link-hover': '#0A53B7',
  'focus-ring': '#0F67E0',
  'action-danger': '#CD1526',
  'action-danger-hover': '#B00A1D',
  'on-danger': '#FFFFFF',
  success: '#00812E',
  'success-bg': '#EFF6F0',
  'success-text': '#007E2D',
  warning: '#AF6200',
  'warning-bg': '#F9F3EE',
  'warning-text': '#A25B00',
  danger: '#CD1526',
  'danger-bg': '#FEF1EF',
  'danger-text': '#C90D23',
  info: '#0F67E0',
  'info-bg': '#EFF5FE',
  'info-text': '#0F67E0',
  neutral: '#696969',
  'neutral-bg': '#F2F2F2',
  'neutral-text': '#525252',
  'hue-ocean-bg': '#E8F0F6',
  'hue-ocean-text': '#1B5E86',
  'hue-teal-bg': '#E8F1EF',
  'hue-teal-text': '#056459',
  'hue-plum-bg': '#F5ECF6',
  'hue-plum-text': '#7E3989',
  chart: '#0F67E0',
  'chart-beside': '#8A8A8A',
  'chart-gridline': '#F1F1F1',
};

/** A near-black with no colour cast; what stands over another part is a step lighter. */
export const DARK: ThemePalette = {
  canvas: '#0E0E0F',
  /* A well is a step LIGHTER than the page in dark: one darker than the canvas cannot be seen. */
  'canvas-sunken': '#1E1E1F',
  surface: '#151516',
  'surface-form': '#131314',
  fill: '#1E1E1F',
  'fill-hover': '#232324',
  'surface-raised': '#2E2E2F',
  'surface-float': '#19191A',
  'line-soft': '#252526',
  'line-strong': '#353536',
  'line-control': '#353536',
  scrim: 'rgba(0,0,0,0.5)',
  'text-primary': '#EBEBEB',
  'text-secondary': '#B4B4B4',
  'text-tertiary': '#959595',
  'text-disabled': '#585858',
  'text-inverse': '#0E0E0F',
  'mark-subtle': '#7A7A7A',
  ink: '#EBEBEB',
  'on-ink': '#0E0E0F',
  ...NAV_DARK,
  ...LOGO_DARK,
  ...SUN_DARK,
  ...MAIN_COLOURS[MAIN_COLOUR_START].dark,
  link: '#59A4FF',
  'link-hover': '#72B2FF',
  'focus-ring': '#59A4FF',
  'action-danger': '#CD1526',
  'action-danger-hover': '#B00A1D',
  'on-danger': '#FFFFFF',
  success: '#52D678',
  'success-bg': '#1E2821',
  'success-text': '#52D678',
  warning: '#FFBC36',
  'warning-bg': '#2C261D',
  'warning-text': '#FFBC36',
  danger: '#FF6E6E',
  'danger-bg': '#2D1F20',
  'danger-text': '#FF6E6E',
  info: '#59A4FF',
  'info-bg': '#1D242E',
  'info-text': '#59A4FF',
  neutral: '#959595',
  'neutral-bg': '#252526',
  'neutral-text': '#B4B4B4',
  'hue-ocean-bg': '#20262B',
  'hue-ocean-text': '#7CC4F0',
  'hue-teal-bg': '#1D2827',
  'hue-teal-text': '#37D5C1',
  'hue-plum-bg': '#29222B',
  'hue-plum-text': '#DD8FE9',
  chart: '#297CEF',
  'chart-beside': '#747474',
  'chart-gridline': '#1F1F20',
};

export const PALETTES: Readonly<Record<ColorScheme, ThemePalette>> = { light: LIGHT, dark: DARK };

/**
 * Every colour, as data, in light and dark. A name is declared once in `COLOR_TOKENS`; each palette
 * is a `Record` over it, so a palette missing a name does not compile.
 *
 * Text tokens clear WCAG AA (4.5:1) on every surface they land on; marks clear 3:1. The pairs and
 * their floors are `contrast.ts`, measured in every mode by `build.ts`.
 */
import { LOGO_DARK, LOGO_LIGHT, LOGO_TOKENS } from './brand';
import { NAV_DARK, NAV_LIGHT, NAV_TOKENS } from './nav';
export const COLOR_TOKENS = [
  // The ladder: page → card → raised control, each one brighter than what holds it.
  'canvas',
  'canvas-sunken',
  'surface',
  'surface-form',
  'fill',
  'fill-hover',
  // A raised control on a well: the segmented thumb. White in light; in dark a step lighter than
  // the well it rides on, which is itself lighter than the page.
  'surface-raised',
  'line-soft',
  'line-strong',
  'scrim',
  // Words.
  'text-primary',
  'text-secondary',
  'text-tertiary',
  'text-disabled',
  'text-inverse',
  'mark-subtle',
  // The ink tag: a tooltip. A chosen chip is not one: it keeps its fill, inside an ink outline.
  'ink',
  'on-ink',
  // The side menu (`nav.ts`).
  ...NAV_TOKENS,
  // The logo (`brand.ts`).
  ...LOGO_TOKENS,
  // The ocean accent: links, focus, selection, the primary action.
  'accent',
  'accent-hover',
  'accent-subtle',
  'action-primary',
  'action-primary-hover',
  'action-primary-pressed',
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
  canvas: '#FAFAFA',
  'canvas-sunken': '#F0F0F1',
  surface: '#FFFFFF',
  'surface-form': '#FFFFFF',
  fill: '#F4F4F5',
  'fill-hover': '#EBEBED',
  'surface-raised': '#FFFFFF',
  'line-soft': '#E4E4E7',
  'line-strong': '#D0D0D5',
  scrim: 'rgba(9,9,11,0.45)',
  'text-primary': '#09090B',
  'text-secondary': '#52525B',
  'text-tertiary': '#62626B',
  'text-disabled': '#B4B4BB',
  'text-inverse': '#FFFFFF',
  'mark-subtle': '#808089',
  ink: '#09090B',
  'on-ink': '#FAFAFA',
  ...NAV_LIGHT,
  ...LOGO_LIGHT,
  accent: '#006EAA',
  'accent-hover': '#005F93',
  'accent-subtle': '#E1EEF7',
  'action-primary': '#006EAA',
  'action-primary-hover': '#005F93',
  'action-primary-pressed': '#00507C',
  success: '#3F9A45',
  'success-bg': '#E3F1DE',
  'success-text': '#2B6A36',
  warning: '#B97A10',
  'warning-bg': '#F8EAD0',
  'warning-text': '#865100',
  danger: '#C4432C',
  'danger-bg': '#F9E2DC',
  'danger-text': '#A62E1C',
  info: '#4D6E96',
  'info-bg': '#E1E9F3',
  'info-text': '#28507A',
  neutral: '#71717A',
  'neutral-bg': '#EBEBED',
  'neutral-text': '#3F3F46',
  'hue-ocean-bg': '#E1EEF7',
  'hue-ocean-text': '#00598A',
  'hue-teal-bg': '#DDF1EE',
  'hue-teal-text': '#11655C',
  'hue-plum-bg': '#F3E6F1',
  'hue-plum-text': '#6A3A65',
  chart: '#006EAA',
  'chart-beside': '#A1A1AA',
  'chart-gridline': '#EDEDEF',
};

/** A neutral charcoal with no blue cast; cards lift by tone. */
export const DARK: ThemePalette = {
  canvas: '#0E0E10',
  /* A well (a track, a skeleton, a disabled box) is a step LIGHTER than the page in dark: one
     darker than the canvas cannot be seen. */
  'canvas-sunken': '#27272A',
  surface: '#18181B',
  'surface-form': '#18181B',
  fill: '#212124',
  'fill-hover': '#2A2A2E',
  'surface-raised': '#34343A',
  'line-soft': '#27272A',
  'line-strong': '#3F3F46',
  scrim: 'rgba(0,0,0,0.62)',
  'text-primary': '#FAFAFA',
  'text-secondary': '#B0B0B8',
  'text-tertiary': '#93939C',
  'text-disabled': '#5A5A63',
  'text-inverse': '#04202F',
  'mark-subtle': '#7F7F88',
  ink: '#FAFAFA',
  'on-ink': '#0E0E10',
  ...NAV_DARK,
  ...LOGO_DARK,
  accent: '#5BB8EC',
  'accent-hover': '#7CC7F0',
  'accent-subtle': '#10283A',
  'action-primary': '#5BB8EC',
  'action-primary-hover': '#7CC7F0',
  'action-primary-pressed': '#9AD4F3',
  success: '#62B56A',
  'success-bg': '#15281A',
  'success-text': '#93D49B',
  warning: '#D9A040',
  'warning-bg': '#2D2411',
  'warning-text': '#EDC27C',
  danger: '#E2735C',
  'danger-bg': '#34190F',
  'danger-text': '#F4A391',
  info: '#6F98C8',
  'info-bg': '#142233',
  'info-text': '#9CC0E8',
  neutral: '#93939C',
  'neutral-bg': '#232326',
  'neutral-text': '#C4C4CB',
  'hue-ocean-bg': '#10283A',
  'hue-ocean-text': '#A6D8F4',
  'hue-teal-bg': '#0F2B28',
  'hue-teal-text': '#8FDCD1',
  'hue-plum-bg': '#2E1A2C',
  'hue-plum-text': '#E7BFE0',
  chart: '#5BB8EC',
  'chart-beside': '#71717A',
  'chart-gridline': '#232326',
};

export const PALETTES: Readonly<Record<ColorScheme, ThemePalette>> = { light: LIGHT, dark: DARK };

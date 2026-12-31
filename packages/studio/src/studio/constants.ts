import type { StudioScreen } from '@raylinea/data/react';
import { ROOF_TINTS, STRING_COLOURS, theme } from '@raylinea/theme';
import type { CSSProperties } from 'react';

/**
 * The room from which Site details stands in two columns: the page's own width once the desktop
 * shell's sidebar takes its share. Below it, the phone's one column.
 */
export const SITE_DETAILS_WIDE_FROM = theme.layout['bp-desktop'] - theme.layout['sidebar-w'];

/** A roof's own glow, by its place in the roofs, as the map and the Roofs list both draw it. */
export function roofTintStyle(roof: number): CSSProperties {
  const token = ROOF_TINTS[roof % ROOF_TINTS.length];
  return { '--hg-roof-tint': `var(--${token})` } as CSSProperties;
}

/** A string's own colour, by its number from 1: on its dot, its cells and its tag on the roof. */
export function stringTintStyle(nth: number): CSSProperties {
  const token = STRING_COLOURS[(nth - 1) % STRING_COLOURS.length];
  return { '--hg-string': `var(--${token})` } as CSSProperties;
}

/** The steps that live in 3D and look at the whole building: its steel under the panels, its cables down a wall, and the finished house. */
export const livesIn3d = (step: StudioScreen['step']): boolean =>
  step === 'structure' || step === 'wiring' || step === 'result';

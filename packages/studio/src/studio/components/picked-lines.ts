import type { ThemePalette } from '@raylinea/theme';

/**
 * Round each row in hand: a blue line, and over its middle a white one as wide as a
 * panel's own frame, so the row keeps its frame and the blue stands outside it.
 */
export const pickedLines = (palette: ThemePalette) => [
  { colour: palette['scene-line'], wide: 7 },
  { colour: palette['scene-mark'], wide: 2 },
];

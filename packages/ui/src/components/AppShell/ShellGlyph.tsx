import type { ShellGlyphProps } from './AppShell.types';
import { SHELL_GLYPHS } from './ShellGlyph.icons';
import { GLYPH_SIZE, GLYPH_STROKE, GLYPH_TURNS } from './ShellGlyph.logic';
import { useGlyphMotion } from './use-glyph-motion';

/**
 * One of the design system's glyphs, hidden from assistive tech unless it has a `label`. `tone`
 * sets the colour from `ShellGlyph.css`; `ink` wins. It moves once as a person reaches what holds it.
 */
export function ShellGlyph({
  name,
  size = 'lg',
  tone = 'secondary',
  ink,
  fill,
  still = false,
  label,
}: ShellGlyphProps) {
  const Glyph = SHELL_GLYPHS[name];
  const ref = useGlyphMotion(name, still);
  return (
    <Glyph
      ref={ref}
      size={GLYPH_SIZE[size]}
      strokeWidth={GLYPH_STROKE}
      fill={fill === 'ink' ? 'currentColor' : (fill ?? 'none')}
      {...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
      className="rl-shell-glyph"
      data-size={size}
      data-turns={GLYPH_TURNS.has(name) ? '' : undefined}
      data-tone={ink === undefined ? tone : undefined}
      style={ink === undefined ? undefined : { color: ink }}
    />
  );
}

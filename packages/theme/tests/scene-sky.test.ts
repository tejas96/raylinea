import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, measurePairs } from '../src/contrast';
import { DARK, FIELD_PALETTE, LIGHT, type ThemePalette } from '../src/tokens/colors';
import { SKY_TOKENS } from '../src/tokens/scene';

/**
 * The sky behind the sun (S2.3, rule S4, Q-S25): its colours are tokens, daylight's
 * one value in every mode, and a studio glass panel over the brightest and the darkest of them keeps
 * its words at AA. The glass's share of the card colour is read from base.css, where it is set.
 */
const MODES: readonly [string, ThemePalette][] = [
  ['light', LIGHT],
  ['dark', DARK],
  ['field', FIELD_PALETTE],
];
const BASE = readFileSync(new URL('../src/css/base.css', import.meta.url), 'utf8');
/** The thinnest strong glass any mode sets: the worst case for the words on it. */
const GLASS_SHARE =
  Math.min(
    ...[...BASE.matchAll(/--glass-strong: color-mix\(in srgb, var\(--surface\) (\d+)%/g)].map((m) =>
      Number(m[1]),
    ),
  ) / 100;

const channels = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
/** `top` laid over `under` at `share`, as the browser mixes the glass in sRGB. */
const over = (top: string, under: string, share: number) =>
  `#${channels(top)
    .map((value, i) => Math.round(value * share + (channels(under)[i] ?? 0) * (1 - share)))
    .map((value) => value.toString(16).padStart(2, '0').toUpperCase())
    .join('')}`;

describe('the sky’s tokens', () => {
  it.each(MODES)('%s mode names every sky colour, one value in every mode', (_mode, palette) => {
    for (const token of SKY_TOKENS) expect(palette[token], token).toBe(LIGHT[token]);
  });

  it('an hour mark’s words keep their floor on its pill', () => {
    const pair = measurePairs(LIGHT).find(
      (p) => p.fg === 'scene-sun-ink' && p.bg === 'scene-sun-noon',
    );
    expect(pair?.passes).toBe(true);
  });
});

describe('a glass panel over the sky keeps its words (Q-S25)', () => {
  it('the glass’s share is read from base.css', () => {
    expect(GLASS_SHARE).toBeGreaterThan(0.5);
  });

  it.each(MODES)('%s mode: over every sky colour, its words pass AA', (_mode, palette) => {
    const weak = SKY_TOKENS.flatMap((sky) => {
      const glass = over(palette.surface, palette[sky], GLASS_SHARE);
      return (['text-primary', 'text-secondary'] as const)
        .map((fg) => ({ sky, fg, ratio: contrastRatio(palette[fg], glass) }))
        .filter((pair) => pair.ratio < 4.5);
    });
    expect(weak).toEqual([]);
  });
});

import type { ThemePalette } from '@raylinea/theme';
import { CanvasTexture, Color, SRGBColorSpace } from 'three';
import { SUN_KEY } from './lidar-scan-look';

/** The sun's colours and numbers on the panels. */

/** A place on the sun's colours, 0 to 1, as its colour, mixed as the card's key mixes them. */
export function sunColourOf(palette: ThemePalette): (at: number) => Color {
  const stops = SUN_KEY.map((name) => {
    const rgb = { r: 0, g: 0, b: 0 };
    new Color(palette[name]).getRGB(rgb, SRGBColorSpace);
    return rgb;
  });
  return (at) => {
    const place = at * (stops.length - 1);
    const under = Math.min(stops.length - 2, Math.floor(place));
    const [a, b] = [stops[under], stops[under + 1]] as [(typeof stops)[0], (typeof stops)[0]];
    const mix = (from: number, to: number) => from + (to - from) * (place - under);
    return new Color().setRGB(mix(a.r, b.r), mix(a.g, b.g), mix(a.b, b.b), SRGBColorSpace);
  };
}

/** How the numbers stand on their picture: so many in a line and so many lines, each a box of pixels. */
const GRID = { across: 11, down: 10, wide: 64, tall: 32 } as const;
/** In whole percent. */
const MOST = 100;
const HALF = 0.5;
const LETTER_SHARE = 0.78;

/** The numbers 0 to 100 on one picture, so a thousand of them are one draw. */
export function numbersPicture(palette: ThemePalette) {
  const { across, down, wide, tall } = GRID;
  const canvas = document.createElement('canvas');
  canvas.width = across * wide;
  canvas.height = down * tall;
  const pen = canvas.getContext('2d');
  if (pen !== null) {
    const face = getComputedStyle(document.documentElement).getPropertyValue('--font-sans');
    pen.font = `600 ${Math.round(tall * LETTER_SHARE)}px ${face.trim() || 'sans-serif'}`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillStyle = palette['scene-mark'];
    for (let i = 0; i <= MOST; i++) {
      const [c, r] = [i % across, Math.floor(i / across)];
      pen.fillText(String(i), (c + HALF) * wide, (r + HALF) * tall);
    }
  }
  return { texture: new CanvasTexture(canvas), across, down };
}

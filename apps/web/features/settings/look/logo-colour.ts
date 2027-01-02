/** How many steps the circle of hues is cut into. */
const HUES = 24;
/** A picture as small as this still has its colours, and is read at once. */
const SIDE = 64;
const CHANNELS = 4;
const FULL = 255;
/** The circle of hues starts at red, in sixths. */
const SIXTHS = 6;
const GREEN_AT = 2;
const BLUE_AT = 4;
const HEX = 16;
const HEX_SIGNS = 2;
/** Greys, near-white and near-black are the ground and the letters, not the colour. */
const LEAST_COLOUR = 0.25;

interface Pixel {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
}

/** Which step of the circle a pixel is on, and how much colour it has: from 0 for a grey to 1. */
function hueOf({ red, green, blue }: Pixel): { readonly step: number; readonly strength: number } {
  const most = Math.max(red, green, blue);
  const spread = most - Math.min(red, green, blue);
  if (spread === 0) return { step: 0, strength: 0 };
  let sixth = (green - blue) / spread;
  if (most === green) sixth = GREEN_AT + (blue - red) / spread;
  else if (most === blue) sixth = BLUE_AT + (red - green) / spread;
  const turn = (sixth + SIXTHS) % SIXTHS;
  return { step: Math.floor((turn / SIXTHS) * HUES) % HUES, strength: spread / FULL };
}

const hexOf = (channel: number) => Math.round(channel).toString(HEX).padStart(HEX_SIGNS, '0');

/** The colours of a picture as `#RRGGBB`, the one with the most of it first. None for one in black and grey. */
function coloursOf(pixels: Uint8ClampedArray): readonly string[] {
  const sums = Array.from({ length: HUES }, () => ({ weight: 0, red: 0, green: 0, blue: 0 }));
  for (let at = 0; at + CHANNELS <= pixels.length; at += CHANNELS) {
    const [red = 0, green = 0, blue = 0, seen = 0] = pixels.subarray(at, at + CHANNELS);
    const { step, strength } = hueOf({ red, green, blue });
    const sum = sums[step];
    if (sum === undefined || strength < LEAST_COLOUR || seen < FULL / 2) continue;
    sum.weight += strength;
    sum.red += red * strength;
    sum.green += green * strength;
    sum.blue += blue * strength;
  }
  return sums
    .filter(({ weight }) => weight > 0)
    .sort((one, other) => other.weight - one.weight)
    .map(({ weight, red, green, blue }) =>
      `#${[red, green, blue].map((sum) => hexOf(sum / weight)).join('')}`.toUpperCase(),
    );
}

/** Reads a picture in the browser. None too for one that the browser cannot draw. */
export async function logoColours(picture: Blob): Promise<readonly string[]> {
  const canvas = document.createElement('canvas');
  canvas.width = SIDE;
  canvas.height = SIDE;
  const page = canvas.getContext('2d', { willReadFrequently: true });
  if (page === null) return [];
  try {
    page.drawImage(await createImageBitmap(picture), 0, 0, SIDE, SIDE);
    return coloursOf(page.getImageData(0, 0, SIDE, SIDE).data);
  } catch {
    return [];
  }
}

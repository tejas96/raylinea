import { pictureShare } from '../scene/design';
import type { Form } from '../scene/files';
import { clamp, mix, type Point, read, smooth } from '../scene/maths';
import type { HouseData } from './scene-data';
import { dayLength, dayStart } from './story';

// The logo artwork: its size, and the middle and radius of its orange dot.
const art = { width: 1474, height: 296, dotX: 516.3, dotY: 43.3, dotRadius: 33.9 } as const;

export type Place = { x: number; y: number; width: number; height: number };
export type Stage = Place & { scale: number };

export const dayPart = (hour: number) => clamp((hour - dayStart) / dayLength);

/** Where the picture sits on the screen. It fills the width and leaves the top for the title. */
export function stageFor(form: Form, data: HouseData, width: number, height: number): Stage {
  const share = pictureShare(form);
  const scale = Math.max(width / data.width, (height * share) / data.height);
  const tall = data.height * scale;
  const y =
    height < 500 ? height * 0.05 : height - tall + Math.max(0, (tall - height * share) * 0.28);
  return { x: (width - data.width * scale) / 2, y, width, height, scale };
}

export function createSunPath(form: Form, data: HouseData, sky: HTMLImageElement) {
  const tall = form === 'tall';
  const margin = tall ? 0.015 : 0.045;
  const horizon = tall ? 0.605 : 0.655;
  const radius = tall ? 17 : 22;
  const canvas = document.createElement('canvas');
  canvas.width = data.width / 4;
  canvas.height = data.height / 4;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) throw new Error('This browser cannot read a picture');
  pen.drawImage(sky, 0, 0, canvas.width, canvas.height);
  const pixels = pen.getImageData(0, 0, canvas.width, canvas.height).data;

  /** True where the picture shows open sky. The point is on the screen. */
  function isSky(stage: Stage, [x, y]: Point) {
    const column = Math.floor((x - stage.x) / stage.scale / 4);
    const row = Math.floor((y - stage.y) / stage.scale / 4);
    if (row < 0) return true;
    if (column < 0 || column >= canvas.width || row >= canvas.height) return false;
    return read(pixels, (row * canvas.width + column) * 4) > 150;
  }

  function at(stage: Stage, part: number): Point {
    const low = (stage.y + horizon * data.height * stage.scale) / stage.height + 0.012;
    const high = tall ? 0.425 : stage.height < 500 ? 0.31 : 0.375;
    const rise = tall
      ? Math.sqrt(Math.max(0, 1 - (2 * part - 1) ** 2))
      : Math.max(0, Math.sin(Math.PI * part)) ** 0.72;
    return [
      mix(margin, 1 - margin, part) * stage.width,
      stage.height * (low - (low - high) * rise),
    ];
  }

  function bigName(stage: Stage): Place {
    const width = Math.min(stage.width * (tall ? 0.82 : 0.58), 900);
    const height = (width * art.height) / art.width;
    const y = stage.height * (tall ? 0.27 : 0.215) - height / 2;
    return { x: (stage.width - width) / 2, y, width, height };
  }

  const dotOf = (name: Place): Point => [
    name.x + (name.width * art.dotX) / art.width,
    name.y + (name.height * art.dotY) / art.height,
  ];

  /** The first point below the dot of the big name that is not sky: the sun comes up there. */
  function riseFrom(stage: Stage): Point {
    const [x] = dotOf(bigName(stage));
    let y = stage.y + 2;
    while (y < stage.height * 0.8 && isSky(stage, [x, y])) y += 2;
    return [x, y];
  }

  /** The opening: up behind the house, into the dot of the name, then the name flies to its corner. */
  function opening(stage: Stage, logo: Place, rise: Point, seconds: number) {
    const big = bigName(stage);
    const fly = smooth(4.4, 5.5, seconds);
    const name: Place = {
      x: mix(big.x, logo.x, fly),
      y: mix(big.y, logo.y, fly),
      width: mix(big.width, logo.width, fly),
      height: mix(big.height, logo.height, fly),
    };
    const risen = smooth(0.35, 2.35, seconds);
    const dot = smooth(2.15, 2.9, seconds);
    const [dotX, dotY] = dotOf(big);
    return {
      name,
      dot,
      risen,
      sun:
        seconds < 2.9 ? ([dotX, mix(rise[1] + radius * 1.6, dotY, risen)] as const) : dotOf(name),
      radius: mix(radius * 1.12, (name.width * art.dotRadius) / art.width, dot),
      reveal: mix(0, 0.4, smooth(2.8, 3.5, seconds)) + 0.6 * smooth(3.3, 4.2, seconds),
    };
  }

  return {
    radius,
    isSky,
    at,
    opening,
    riseFrom,
    /** The hour under a finger. */
    hourAt: (x: number, width: number) =>
      dayStart + dayLength * clamp((x / width - margin) / (1 - 2 * margin)),
  };
}
export type SunPath = ReturnType<typeof createSunPath>;

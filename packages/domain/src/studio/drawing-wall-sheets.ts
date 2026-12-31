import { DRAWING_BODY } from './drawing-frame';
import type { Room } from './drawing-pen';
import { type WallNamed, wallHeadWide, wallRoom } from './drawing-wall-view';
import type { WallSeen } from './drawing-walls';
import type { DrawingWords } from './drawing-words';

/** The walls of the equipment layout on their sheets. */

/** From the finest: a wall is read best where its boxes are large. */
const SCALES = [20, 25, 30, 40, 50, 75, 100] as const;
/** More walls than one sheet takes go on to the next one, no smaller than this. */
const SMALLEST = 50;
/** For a wall with a box so high up that it is too high for a sheet at that scale. */
const FAR_SCALES = [75, 100, 150, 200, 500, 1_000, 5_000] as const;
export const WALLS: Room = {
  ...{ x: DRAWING_BODY.x + 6, y: DRAWING_BODY.y + 2 },
  ...{ w: DRAWING_BODY.w - 12, h: DRAWING_BODY.h - 22 },
};
const BESIDE = 8;

export type Named = WallSeen & { readonly named: WallNamed };
type Placed = Named & Pick<Room, 'x' | 'y'>;

const fitsAt = (wall: WallSeen, scale: number): boolean => {
  const { w, h } = wallRoom(wall, scale);
  return w <= WALLS.w && h <= WALLS.h;
};

/** The walls side by side in rows, on as many sheets as they take. */
function laidAt(
  walls: readonly Named[],
  scale: number,
  words: DrawingWords,
): readonly (readonly Placed[])[] {
  const said = { equipment: words.electric.build.equipment, lengthUnit: words.lengthUnit };
  const sheets: Placed[][] = [[]];
  let [x, y, high] = [0, 0, 0];
  for (const wall of walls) {
    const { w, h } = wallRoom(wall, scale);
    const wide = Math.max(w, wallHeadWide(wall, wall.named, said));
    if (x > 0 && x + wide > WALLS.w) [x, y, high] = [0, y + high, 0];
    if (y > 0 && y + h > WALLS.h) {
      sheets.push([]);
      [x, y, high] = [0, 0, 0];
    }
    sheets.at(-1)?.push({ ...wall, x: WALLS.x + x, y: WALLS.y + y });
    x += wide + BESIDE;
    high = Math.max(high, h);
  }
  return sheets;
}

/** The walls of one sheet, at its scale. */
export interface WallSheet {
  readonly scale: number;
  readonly on: readonly Placed[];
}

/**
 * All walls on one sheet at the finest scale that has room, else on more sheets at the smallest one they are still
 * read at. One that has no room even there has a sheet of its own.
 */
export function wallSheets(walls: readonly Named[], words: DrawingWords): readonly WallSheet[] {
  const near = walls.filter((wall) => fitsAt(wall, SMALLEST));
  const far = walls.filter((wall) => !near.includes(wall));
  const laid = SCALES.flatMap((scale) =>
    near.length > 0 && near.every((wall) => fitsAt(wall, scale))
      ? [{ scale, sheets: laidAt(near, scale, words) }]
      : [],
  );
  const best =
    laid.find(({ sheets }) => sheets.length === 1) ?? laid.find(({ scale }) => scale === SMALLEST);
  return [
    ...(best?.sheets ?? []).map((on) => ({ scale: best?.scale ?? SMALLEST, on })),
    ...far.map((wall): WallSheet => {
      const scale = FAR_SCALES.find((each) => fitsAt(wall, each)) ?? FAR_SCALES[0];
      return { scale, on: [{ ...wall, x: WALLS.x, y: WALLS.y }] };
    }),
  ];
}

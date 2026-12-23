import { type PanelSpot, stringWaysOf, type WiringDrawn } from '@raylinea/data/react';
import type { ModelPoint } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { Color } from 'three';
import { stringColour } from './wiring-tint';

/** The lines of the wiring as numbers for one mesh each (`T-M05-006`): two ends a piece, a colour an end. */
export interface LineSet {
  readonly positions: Float32Array;
  readonly colours: Float32Array;
}

/** In the top view all lies on the map, the cables over the glass and the strings over the cables. */
const FLAT_M = { string: 0.075, cable: 0.065, arrow: 0.08 } as const;
/** An arrow between two panels: half its length, how far its tail goes back, and how far it is over the line. */
const ARROW_M = { half: 0.13, tail: 0.09, over: 0.015 } as const;
const HALF = 0.5;

type Spots = ReadonlyMap<string, PanelSpot>;
type Rgb = readonly [number, number, number];

const rgbOf = (colour: string): Rgb => {
  const { r, g, b } = new Color(colour);
  return [r, g, b];
};

/** The pieces of some ways, each with its colour. */
function linesOf(
  ways: readonly { readonly points: readonly ModelPoint[]; readonly colour: Rgb }[],
  flatM: number | null,
): LineSet {
  const positions: number[] = [];
  const colours: number[] = [];
  for (const { points, colour } of ways) {
    for (const [i, { east, north, up }] of points.entries()) {
      const to = points[i + 1];
      if (to === undefined) continue;
      positions.push(east, flatM ?? up, -north, to.east, flatM ?? to.up, -to.north);
      colours.push(...colour, ...colour);
    }
  }
  return { positions: Float32Array.from(positions), colours: Float32Array.from(colours) };
}

/** The strings' own lines over the glass; none of a string that steps back. */
export function stringLinesOf(
  { strings, look }: Pick<WiringDrawn, 'strings' | 'look'>,
  spots: Spots,
  palette: ThemePalette,
  flat: boolean,
): LineSet {
  const ways = strings
    .filter(({ faint }) => !faint)
    .flatMap(({ nth, panels }) => {
      const colour = rgbOf(look === 'offer' ? palette['scene-mark'] : stringColour(palette, nth));
      return stringWaysOf(panels, spots).lines.map((points) => ({ points, colour }));
    });
  return linesOf(ways, flat ? FLAT_M.string : null);
}

/** The cables: each string's in its colour, the grid's side in the colour of a live wire. */
export function cableLinesOf(
  { cables, look }: Pick<WiringDrawn, 'cables' | 'look'>,
  palette: ThemePalette,
  flat: boolean,
): LineSet {
  const own = (nth: number | null) =>
    nth === null ? palette['scene-wire-grid'] : stringColour(palette, nth);
  return linesOf(
    cables.map((cable) => ({
      points: cable.points,
      colour: rgbOf(look === 'offer' ? palette['scene-mark'] : own(cable.nth)),
    })),
    flat ? FLAT_M.cable : null,
  );
}

/** The green wires to the earth pits. */
export const earthLinesOf = (
  pits: WiringDrawn['pits'],
  palette: ThemePalette,
  flat: boolean,
): LineSet =>
  linesOf(
    pits.flatMap(({ way }) =>
      way === null
        ? []
        : [
            {
              points: [way.from, ...way.pieces.map(({ to }) => to)],
              colour: rgbOf(palette['scene-wire-earth']),
            },
          ],
    ),
    flat ? FLAT_M.cable : null,
  );

/** A small arrow between two panels, the way the current goes; none where the numbers say it. */
export function arrowsOf(
  strings: WiringDrawn['strings'],
  spots: Spots,
  flat: boolean,
): Float32Array {
  const out: number[] = [];
  for (const { panels, faint, picked } of strings) {
    if (faint || picked) continue;
    for (const [a, b] of stringWaysOf(panels, spots).steps) {
      const run = [b.east - a.east, flat ? 0 : b.up - a.up, -(b.north - a.north)] as const;
      const long = Math.hypot(...run) || 1;
      const [x, y, z] = run.map((each) => each / long) as [number, number, number];
      // Across the line, level with the ground: an arrow lies on the glass as the line does.
      const wide = Math.hypot(x, z) || 1;
      const [ax, az] = [-z / wide, x / wide];
      const middle = [
        (a.east + b.east) * HALF,
        flat ? FLAT_M.arrow : (a.up + b.up) * HALF + ARROW_M.over,
        -(a.north + b.north) * HALF,
      ] as const;
      const at = (along: number, across: number) => [
        middle[0] + x * along + ax * across,
        middle[1] + y * along,
        middle[2] + z * along + az * across,
      ];
      out.push(
        ...at(ARROW_M.half, 0),
        ...at(-ARROW_M.tail, ARROW_M.half),
        ...at(-ARROW_M.tail, -ARROW_M.half),
      );
    }
  }
  return Float32Array.from(out);
}

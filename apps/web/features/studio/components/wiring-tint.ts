import type { PanelRowShown, WiringDrawn } from '@raylinea/data/react';
import { STRING_COLOURS, type ThemePalette } from '@raylinea/theme';
import { Color } from 'three';
import { sceneAt } from './scene-point';

/**
 * The panels in their string's colour (`T-M05-006`, board `A2`): one mesh over every panel of the design,
 * four corners each, so a site of 10,000 panels is one draw and a string that changed is only new colours.
 */

/** Over the glass by a hair, and in from the frame, so the panel's own edge still shows. */
const OVER_M = 0.012;
const IN_M = 0.02;
const CORNERS = 4;
const XYZ = 3;
const RGBA = 4;
/** Two triangles a panel, by its own four corners. */
const TWO_TRIANGLES: readonly number[] = [0, 1, 2, 1, CORNERS - 1, 2];
const HALF = 0.5;

/** How much of the glass the colour covers. */
const SHARE = {
  ...{ string: 0.66, offer: 0.42, faint: 0.12, free: 0.62, off: 0.62, dark: 0.62 },
} as const;

export interface PanelFaces {
  readonly positions: Float32Array;
  readonly index: Uint32Array;
  /** Each panel's place in the mesh, by its row and its cell. */
  readonly nthOf: ReadonlyMap<string, ReadonlyMap<number, number>>;
  readonly count: number;
}

/** Four corners over each panel. `flatM`: all at this height over the map, as the top view draws them. */
export function panelFacesOf(rows: readonly PanelRowShown[], flatM: number | null): PanelFaces {
  const count = rows.reduce((sum, { model }) => sum + model.panels.length, 0);
  const positions = new Float32Array(count * CORNERS * XYZ);
  const index = new Uint32Array(count * TWO_TRIANGLES.length);
  const nthOf = new Map<string, Map<number, number>>();
  let nth = 0;
  for (const { id, size, model } of rows) {
    const mine = new Map<number, number>();
    nthOf.set(id, mine);
    const wide = size.alongM * HALF - IN_M;
    const high = size.upM * HALF - IN_M;
    for (const { cell, side, at } of model.panels) {
      const ways = model.sides[side];
      if (ways === undefined) continue;
      const { along, up, normal } = ways;
      const corner = (x: number, y: number) =>
        sceneAt(
          at.east + along.east * x + up.east * y + normal.east * OVER_M,
          at.north + along.north * x + up.north * y + normal.north * OVER_M,
          flatM ?? at.up + along.up * x + up.up * y + normal.up * OVER_M,
        );
      const four = [
        corner(-wide, -high),
        corner(wide, -high),
        corner(-wide, high),
        corner(wide, high),
      ];
      positions.set(four.flat(), nth * CORNERS * XYZ);
      index.set(
        TWO_TRIANGLES.map((one) => nth * CORNERS + one),
        nth * TWO_TRIANGLES.length,
      );
      mine.set(cell, nth);
      nth += 1;
    }
  }
  return { positions, index, nthOf, count: nth };
}

/** A string's colour, by its number. */
export const stringColour = (palette: ThemePalette, nth: number): string =>
  palette[STRING_COLOURS[(nth - 1) % STRING_COLOURS.length] ?? STRING_COLOURS[0]];

type TintsDrawn = Pick<WiringDrawn, 'strings' | 'free' | 'off' | 'dark' | 'look'>;

/** The colours of every panel, clear where a panel is on nothing. */
export function panelTintsOf(
  { nthOf, count }: PanelFaces,
  { strings, free, off, dark, look }: TintsDrawn,
  palette: ThemePalette,
): Float32Array {
  const colours = new Float32Array(count * CORNERS * RGBA);
  const paint = (panels: WiringDrawn['free'], colour: string, share: number) => {
    const { r, g, b } = new Color(colour);
    const four = Array.from({ length: CORNERS }, () => [r, g, b, share]).flat();
    for (const { row, cell } of panels) {
      const nth = nthOf.get(row)?.get(cell);
      if (nth !== undefined) colours.set(four, nth * CORNERS * RGBA);
    }
  };
  for (const { nth, panels, faint } of strings) {
    const colour = look === 'offer' ? palette['scene-panel-offer'] : stringColour(palette, nth);
    paint(panels, colour, faint ? SHARE.faint : SHARE[look === 'offer' ? 'offer' : 'string']);
  }
  paint(free, palette['scene-look'], SHARE.free);
  paint(off, palette['scene-bad'], SHARE.off);
  paint(dark, palette['scene-shade'], SHARE.dark);
  return colours;
}

/** Some panels in one colour, for the moment they changed their string. */
export function facesOnly(
  { positions, nthOf }: PanelFaces,
  panels: WiringDrawn['free'],
): { readonly positions: Float32Array; readonly index: Uint32Array } {
  const each = CORNERS * XYZ;
  const nths = panels.flatMap(({ row, cell }) => nthOf.get(row)?.get(cell) ?? []);
  const out = new Float32Array(nths.length * each);
  for (const [i, nth] of nths.entries()) {
    out.set(positions.subarray(nth * each, (nth + 1) * each), i * each);
  }
  const index = nths.flatMap((_, i) => TWO_TRIANGLES.map((one) => i * CORNERS + one));
  return { positions: out, index: Uint32Array.from(index) };
}

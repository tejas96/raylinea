import type { PanelRowShown } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { BoxGeometry, CanvasTexture, Matrix4, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';

/**
 * The panels' meshes (plan §10): one shape for every panel of a model, placed by a
 * matrix each, and its glass drawn once on a canvas with its frame and its cell lines, so a roof of
 * a thousand panels is a few draws. Scene space: x east, y up, z south.
 */

/** The canvas a panel's face is drawn on, in pixels: its short side, and its long one. */
const FACE_PX = { short: 256, long: 512 };
const CELLS = { across: 6, along: 12 };
/** A frame is this share of a panel's short side, and an offered panel's white edge this much. */
const FRAME_SHARE = 0.028;
const EDGE_SHARE = 0.05;
/** An offered panel lets the roof through; its edge hardly does. */
const OFFER_OPACITY = 0.62;
/** A cell line, and the wider one in the middle of a panel of half cells, in the canvas's pixels. */
const LINE_PX = { cell: 2, middle: 5 };
const HALF = 0.5;

/** A placed panel's glass and its cell lines: in 3D, and seen from straight above. */
const INK = {
  real: { glass: 'scene-panel-glass', line: 'scene-panel-cell' },
  flat: { glass: 'scene-panel-top', line: 'scene-panel-top-cell' },
} as const satisfies Record<string, Readonly<Record<'glass' | 'line', keyof ThemePalette>>>;

/** A panel's face: placed, placed and seen from straight above, or offered. */
export type PanelGlass = keyof typeof INK | 'offer';

/** The frame, the glass and the cell lines of one placed panel. */
function drawPlaced(to: CanvasRenderingContext2D, glass: keyof typeof INK, palette: ThemePalette) {
  const { short: width, long: length } = FACE_PX;
  const edge = width * FRAME_SHARE;
  const ink = INK[glass];
  to.fillStyle = palette['scene-panel-frame'];
  to.fillRect(0, 0, width, length);
  to.fillStyle = palette[ink.glass];
  to.fillRect(edge, edge, width - 2 * edge, length - 2 * edge);
  to.fillStyle = palette[ink.line];
  const inX = width - 2 * edge;
  const inY = length - 2 * edge;
  for (let i = 1; i < CELLS.across; i += 1) {
    to.fillRect(edge + (inX * i) / CELLS.across - LINE_PX.cell * HALF, edge, LINE_PX.cell, inY);
  }
  for (let i = 1; i < CELLS.along; i += 1) {
    const thick = i * 2 === CELLS.along ? LINE_PX.middle : LINE_PX.cell;
    to.fillRect(edge, edge + (inY * i) / CELLS.along - thick * HALF, inX, thick);
  }
}

/** One panel offered: clear glass in a white edge. */
function drawOffered(to: CanvasRenderingContext2D, palette: ThemePalette) {
  const { short: width, long: length } = FACE_PX;
  const edge = width * EDGE_SHARE;
  to.globalAlpha = OFFER_OPACITY;
  to.fillStyle = palette['scene-panel-offer'];
  to.fillRect(0, 0, width, length);
  to.globalAlpha = 1;
  to.strokeStyle = palette['scene-mark'];
  to.lineWidth = edge;
  to.strokeRect(edge * HALF, edge * HALF, width - edge, length - edge);
}

/** How sharp a panel's lines stay at a low angle (three.js's anisotropy). */
const SHARP = 8;

/** The picture on a panel's face. */
export function glassTextureOf(glass: PanelGlass, palette: ThemePalette): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = FACE_PX.short;
  canvas.height = FACE_PX.long;
  const to = canvas.getContext('2d');
  if (to !== null) {
    if (glass === 'offer') drawOffered(to, palette);
    else drawPlaced(to, glass, palette);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  // Panels are seen at a low angle in 3D: their lines stay lines.
  texture.anisotropy = SHARP;
  return texture;
}

/** A box's faces in three.js's order; six indices each. */
const FACE = { indices: 6, glass: 2, back: 3 };

/**
 * One panel as a unit box: its glass face first, then its four sides, its back left out, so a panel
 * costs ten triangles in two draws.
 */
export function panelBoxOf(): BoxGeometry {
  const box = new BoxGeometry(1, 1, 1);
  const index = Array.from(box.getIndex()?.array ?? []);
  const face = (i: number) => index.slice(i * FACE.indices, (i + 1) * FACE.indices);
  const faces = Array.from({ length: index.length / FACE.indices }, (_, i) => i);
  const sides = faces.filter((i) => i !== FACE.glass && i !== FACE.back).flatMap(face);
  box.setIndex([...face(FACE.glass), ...sides]);
  box.clearGroups();
  box.addGroup(0, FACE.indices, 0);
  box.addGroup(FACE.indices, sides.length, 1);
  return box;
}

/** A panel with no thickness, lying face up: an offered one, and every one from straight above. */
export const panelFaceOf = (): PlaneGeometry => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** A leg, a beam or a foot: a unit box, set to its size by its matrix. */
export const plainBoxOf = (): BoxGeometry => new BoxGeometry(1, 1, 1);

const toScene = (way: { east: number; north: number; up: number }) =>
  new Vector3(way.east, way.up, -way.north);

/**
 * Where each panel of the rows stands, as the matrix that sets the unit panel there. `flatM`: lying
 * on the map at this height, as the top view draws it — with its own height the lens would push it
 * outward, over the edge gap's line; `null` in 3D.
 */
export function panelMatricesOf(
  rows: readonly PanelRowShown[],
  thickM: number,
  flatM: number | null,
  only: (row: PanelRowShown, cell: number) => boolean = () => true,
): Matrix4[] {
  return rows.flatMap((row) => {
    const { alongM, upM } = row.size;
    const sideways = row.way === 'sideways';
    const bases = row.model.sides.map((side) => {
      const flat = (way: { east: number; north: number; up: number }) =>
        toScene(flatM === null ? way : { ...way, up: 0 });
      const along = flat(side.along).multiplyScalar(alongM);
      const up = flat(side.up).multiplyScalar(upM);
      const short = sideways ? up : along;
      const normal = flatM === null ? toScene(side.normal) : new Vector3(0, 1, 0);
      // The long side is taken square to the other two, so the box is never turned inside out.
      const long = new Vector3()
        .crossVectors(short, normal)
        .setLength((sideways ? along : up).length());
      return { short, normal, long };
    });
    const shown = row.model.panels.filter(({ cell }) => only(row, cell));
    return shown.map(({ at, side }) => {
      const { short, normal, long } = bases[side] as (typeof bases)[number];
      const middle = new Vector3(at.east, flatM ?? at.up, -at.north).addScaledVector(
        normal,
        -thickM * HALF,
      );
      return new Matrix4()
        .makeBasis(short, normal.clone().multiplyScalar(thickM), long)
        .setPosition(middle);
    });
  });
}

/** The sides of a leg and of a beam, and the foot each hold gives a leg: how wide, how high. */
const LEG_M = 0.05;
const BEAM_M = 0.05;
const FOOT_M: Readonly<Record<string, { readonly wide: number; readonly high: number }>> = {
  blocks: { wide: 0.36, high: 0.22 },
  weights: { wide: 0.4, high: 0.08 },
  bolted: { wide: 0.18, high: 0.02 },
  walk_under: { wide: 0.24, high: 0.02 },
};

/** A leg or a foot is never of no height: the unit box would turn flat. */
const LEAST_HIGH_M = 0.01;

/** The legs and the beams of the rows, as matrices of the plain box. */
export function frameMatricesOf(rows: readonly PanelRowShown[]): Matrix4[] {
  return rows.flatMap(({ model }) => [
    ...model.legs.map(({ east, north, footM, headM }) => {
      const high = Math.max(headM - footM, LEAST_HIGH_M);
      return new Matrix4()
        .makeScale(LEG_M, high, LEG_M)
        .setPosition(east, footM + high * HALF, -north);
    }),
    ...model.beams.map(({ from, to }) => {
      const start = toScene(from);
      const run = toScene(to).sub(start);
      const along = run.clone().normalize();
      const across = new Vector3(0, 1, 0).cross(along).normalize();
      return new Matrix4()
        .makeBasis(
          along.clone().multiplyScalar(run.length()),
          new Vector3().crossVectors(along, across).multiplyScalar(-BEAM_M),
          across.multiplyScalar(BEAM_M),
        )
        .setPosition(start.addScaledVector(run, HALF).add(new Vector3(0, -BEAM_M, 0)));
    }),
  ]);
}

/** What each leg stands on: a block, a weight or a plate, by what holds its row. */
export function footMatricesOf(rows: readonly PanelRowShown[]): Matrix4[] {
  return rows.flatMap(({ model, hold }) => {
    const foot = FOOT_M[hold];
    if (foot === undefined) return [];
    return model.legs.map(({ east, north, footM, headM }) => {
      const high = Math.min(foot.high, Math.max(headM - footM, LEAST_HIGH_M));
      return new Matrix4()
        .makeScale(foot.wide, high, foot.wide)
        .setPosition(east, footM + high * HALF, -north);
    });
  });
}

import type { BoxDrawn, ThingDrawn } from '@raylinea/data/react';
import type { StandSize } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The shape of an inverter, a battery, a board, the main panel and the meter (`T-M05-006`, boards `A2`,
 * `E11`, `E32`): one mesh each, its colours in its corners. Each is made at its true size with its face to +z.
 */

type Case = 'inverter' | 'inside' | ThingDrawn['what'];

/** A piece of a case. Its middle (0 where it is not said) and its size are shares of the case's own. */
interface Piece {
  readonly as: 'box' | 'round' | 'peg';
  readonly token: keyof ThemePalette;
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly w: number;
  readonly h: number;
  readonly d: number;
}

const INVERTER = {
  plate: { as: 'box', token: 'scene-board-window', z: -0.36, w: 0.75, h: 0.77, d: 0.28 },
  body: { as: 'round', token: 'scene-box-case', z: 0.02, w: 1, h: 1, d: 0.92 },
  front: { as: 'round', token: 'scene-box-front', y: 0.11, z: 0.45, w: 0.8, h: 0.58, d: 0.14 },
  lamp: { as: 'box', token: 'scene-clear', x: -0.25, y: 0.27, z: 0.53, w: 0.06, h: 0.045, d: 0.01 },
  bar: {
    ...{ as: 'box', token: 'scene-box-screen', x: 0.12, y: 0.27, z: 0.53 },
    ...{ w: 0.33, h: 0.024, d: 0.01 },
  },
} as const satisfies Record<string, Piece>;

/** The glands a cable goes in by, under the case. */
const GLANDS = {
  from: -0.35,
  step: 0.175,
  count: 5,
  down: -0.54,
  wide: 0.065,
  high: 0.11,
} as const;

const WINDOW = {
  ...{ as: 'box', token: 'scene-board-window' },
  ...{ y: 0.1, z: 0.5, w: 0.7, h: 0.45, d: 0.06 },
} as const satisfies Piece;

const BOARD = {
  body: { as: 'round', token: 'scene-board-case', w: 1, h: 1, d: 1 },
  window: WINDOW,
} as const satisfies Record<string, Piece>;

const METER = {
  body: { as: 'round', token: 'scene-meter-case', w: 1, h: 1, d: 1 },
  window: WINDOW,
  screen: { as: 'box', token: 'scene-meter-screen', y: 0.18, z: 0.54, w: 0.6, h: 0.17, d: 0.04 },
} as const satisfies Record<string, Piece>;

/** A battery on the floor or on its wall: a white case in two parts, with a green light on each. */
const BATTERY = {
  body: { as: 'round', token: 'scene-box-case', w: 1, h: 1, d: 1 },
  seam: { as: 'box', token: 'scene-board-window', z: 0.49, w: 0.98, h: 0.008, d: 0.04 },
  upper: { as: 'box', token: 'scene-clear', y: 0.36, z: 0.5, w: 0.46, h: 0.012, d: 0.03 },
  lower: { as: 'box', token: 'scene-clear', y: -0.12, z: 0.5, w: 0.46, h: 0.012, d: 0.03 },
} as const satisfies Record<string, Piece>;

/** The switch the power company can lock: its handle in the place of a window. */
const SWITCH = {
  body: BOARD.body,
  plate: { as: 'box', token: 'scene-board-window', z: 0.5, w: 0.62, h: 0.66, d: 0.06 },
  handle: { as: 'box', token: 'scene-bad', y: 0.02, z: 0.62, w: 0.16, h: 0.42, d: 0.2 },
} as const satisfies Record<string, Piece>;

/** How round a case's edge is, as a share of its smallest side, and the flat faces that make it. */
const ROUNDED = { share: 0.17, faces: 3 } as const;
const PEG_SIDES = 12;
const XYZ = 3;

/** An inverter in a room: from outside only the hole its cable goes in by, with the switch beside it. In metres. */
const HOLE = {
  plate: { as: 'peg', token: 'scene-box-front', z: 0.03, w: 0.18, h: 0.06, d: 0.18 },
  body: { as: 'box', token: 'scene-board-case', y: 0.27, z: 0.06, w: 0.26, h: 0.34, d: 0.12 },
  handle: { as: 'box', token: 'scene-bad', y: 0.29, z: 0.14, w: 0.12, h: 0.05, d: 0.04 },
} as const satisfies Record<string, Piece>;
const METRE = { wideM: 1, highM: 1, deepM: 1 } as const;

const inColour = (shape: BufferGeometry, colour: string): BufferGeometry => {
  const plain = shape.index === null ? shape : shape.toNonIndexed();
  if (plain !== shape) shape.dispose();
  const { r, g, b } = new Color(colour);
  const { count } = plain.getAttribute('position');
  const colours = Array.from({ length: count }, () => [r, g, b]).flat();
  plain.setAttribute('color', new Float32BufferAttribute(colours, XYZ));
  plain.deleteAttribute('uv');
  return plain;
};

function shapeOf(as: Piece['as'], w: number, h: number, d: number): BufferGeometry {
  if (as === 'peg') return new CylinderGeometry(w / 2, w / 2, h, PEG_SIDES);
  if (as === 'box') return new BoxGeometry(w, h, d);
  return new RoundedBoxGeometry(w, h, d, ROUNDED.faces, Math.min(w, h, d) * ROUNDED.share);
}

function joined(shapes: BufferGeometry[]): BufferGeometry {
  const all = mergeGeometries(shapes);
  for (const shape of shapes) shape.dispose();
  return all;
}

type Size = Pick<StandSize, 'wideM' | 'highM' | 'deepM'>;

const piecesOf = (pieces: readonly Piece[], { wideM, highM, deepM }: Size, palette: ThemePalette) =>
  pieces.map(({ as, token, x = 0, y = 0, z = 0, w, h, d }) =>
    inColour(
      shapeOf(as, w * wideM, h * highM, d * deepM).translate(x * wideM, y * highM, z * deepM),
      palette[token],
    ),
  );

/** A case at its true size, its middle at 0 and its face to +z. */
export function caseShapeOf(kind: Case, size: Size, palette: ThemePalette): BufferGeometry {
  if (kind === 'inside') return joined(piecesOf(Object.values(HOLE), METRE, palette));
  if (kind === 'meter' || kind === 'solar_meter') {
    return joined(piecesOf(Object.values(METER), size, palette));
  }
  if (kind === 'battery') return joined(piecesOf(Object.values(BATTERY), size, palette));
  if (kind === 'lock_switch') return joined(piecesOf(Object.values(SWITCH), size, palette));
  if (kind !== 'inverter') return joined(piecesOf(Object.values(BOARD), size, palette));
  const { from, step, count, down, wide, high } = GLANDS;
  const glands = Array.from({ length: count }, (_, i): Piece => {
    const at = { x: from + i * step, y: down };
    return { as: 'peg', token: 'scene-box-front', ...at, w: wide, h: high, d: wide };
  });
  return joined(piecesOf([...Object.values(INVERTER), ...glands], size, palette));
}

/** The stand of a case on a roof or on the ground: two posts on their blocks, two rails, and a rain cover. */
const STAND = { post: 0.05, apart: 0.68, cover: 0.02, over: 0.05, wide: 0.12, tip: 0.14 } as const;
const FOOT = { wide: 0.22, high: 0.1, deep: 0.26 } as const;
const RAIL_AT = 0.29;

/** `underM`: from the floor to the underside of the case. */
export function standShapeOf({ wideM, highM, deepM }: Size, underM: number, palette: ThemePalette) {
  const steel = palette['scene-panel-frame'];
  const { post, apart, cover, over, wide, tip } = STAND;
  const high = underM + highM + over;
  const back = -deepM / 2 - post / 2;
  const floor = -highM / 2 - underM;
  const x = (wideM * apart) / 2;
  const sides = [-x, x].flatMap((side) => [
    inColour(new BoxGeometry(post, high, post).translate(side, floor + high / 2, back), steel),
    inColour(
      new BoxGeometry(FOOT.wide, FOOT.high, FOOT.deep).translate(side, floor + FOOT.high / 2, back),
      palette['scene-roof-concrete'],
    ),
  ]);
  const rails = [-RAIL_AT, RAIL_AT].map((at) =>
    inColour(new BoxGeometry(wideM * apart, post, post).translate(0, at * highM, back), steel),
  );
  const roof = new BoxGeometry(wideM + 2 * wide, cover, deepM + 2 * wide + post)
    .rotateX(tip)
    .translate(0, highM / 2 + over + cover, 0);
  return joined([...sides, ...rails, inColour(roof, steel)]);
}

/** A small room on the ground, round a case that stands in it. */
const ROOM = { wide: 1.7, high: 2.3, deep: 1.5, roof: 0.12, out: 0.15 } as const;
const DOOR = { wide: 0.8, high: 2, deep: 0.04, side: 0.3 } as const;

/** `middleM`: how far the middle of the case is over the floor. */
export function roomShapeOf(middleM: number, palette: ThemePalette) {
  const { wide, high, deep, roof, out } = ROOM;
  const at = (up: number) => up - middleM;
  return joined([
    inColour(
      new BoxGeometry(wide, high, deep).translate(0, at(high / 2), 0),
      palette['scene-wall'],
    ),
    inColour(
      new BoxGeometry(wide + 2 * out, roof, deep + 2 * out).translate(0, at(high + roof / 2), 0),
      palette['scene-roof-concrete'],
    ),
    inColour(
      new BoxGeometry(DOOR.wide, DOOR.high, DOOR.deep).translate(
        DOOR.side,
        at(DOOR.high / 2),
        deep / 2,
      ),
      palette['scene-roof-brown'],
    ),
  ]);
}

const HALF_TURN = 180;
/** The turn about the scene's up that brings a case's face from +z to a compass way. */
export const turnOf = ({ faceDeg }: Pick<BoxDrawn['pose'], 'faceDeg'>): number =>
  Math.PI - (faceDeg * Math.PI) / HALF_TURN;

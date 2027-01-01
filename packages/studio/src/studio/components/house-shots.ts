import {
  type ObjectShown,
  type PanelRowShown,
  type SceneLightView,
  sceneLightViewOf,
} from '@raylinea/data/react';
import {
  type House3dFacts,
  type HousePicture,
  type ShadowBox,
  type SunPicture,
  VIEW_TILT_3D,
} from '@raylinea/domain';
import { Box3, MathUtils, Matrix4, type PerspectiveCamera, Vector3 } from 'three';
import { fieldOfView } from './camera-limits';
import type { SceneFit } from './camera-poses';

/**
 * Where a camera stands for each of the pictures that a proposal has of the house: how big each is, the room it
 * leaves round the house for the words of its page, and the side the house is looked at from.
 */

interface Frame {
  readonly widthPx: number;
  readonly heightPx: number;
  /** The room round the house, as shares of the picture's height and width. */
  readonly over: number;
  readonly under: number;
  readonly beside: number;
}

/**
 * The cover's words stand over its foot. The wide one is cut on two pages, lower on paper and narrower in the link: the
 * house stands in what both show. The two small ones lose a little of their top and foot on paper.
 */
const FRAME: Readonly<Record<HousePicture, Frame>> = {
  cover: { widthPx: 1080, heightPx: 1528, over: 0.13, under: 0.36, beside: 0.07 },
  whole: { widthPx: 1440, heightPx: 720, over: 0.18, under: 0.18, beside: 0.14 },
  top: { widthPx: 900, heightPx: 600, over: 0.16, under: 0.16, beside: 0.06 },
  close: { widthPx: 900, heightPx: 600, over: 0.13, under: 0.13, beside: 0.02 },
};
/** The sun on the panels: the year is the large one of its page, the hours stand three beside each other. */
const YEAR_FRAME: Frame = { widthPx: 1000, heightPx: 910, over: 0.05, under: 0.05, beside: 0.05 };
const HOUR_FRAME: Frame = { widthPx: 660, heightPx: 440, over: 0.05, under: 0.05, beside: 0.05 };

/** How far round from the side the panels look to: two sides of the house show, and the glass of the panels. */
const CORNER_TURN_DEGREES = 30;
const CORNER_TURN = CORNER_TURN_DEGREES * MathUtils.DEG2RAD;
/** The sun stands as far round again from the camera: it lights both sides that show, and no panel throws it into the camera. */
export const shotSun = { turn: CORNER_TURN, elevationDegrees: 50, southDegrees: 180 } as const;
const CLOSE_TILT_DEGREES = 40;
/** The panels that the close picture is of; those round them fill the rest of it. */
const CLOSE_PANELS = 8;
/** Under this a panel looks up more than to any side. */
const LEVEL = 0.03;

interface Pose {
  /** From south, to the east; and from straight above. */
  readonly turn: number;
  readonly tilt: number;
}

type Row = Pick<PanelRowShown, 'model' | 'size'>;

/** The way the panels of a row look, from south to the east; `0` for ones that lie level. */
function facingOf(row: Row | null): number {
  const normal = row?.model.sides[0]?.normal;
  if (normal === undefined || Math.hypot(normal.east, normal.north) < LEVEL) return 0;
  return Math.atan2(normal.east, -normal.north);
}

export const pointOf = (at: { readonly east: number; readonly north: number }, upM: number) =>
  new Vector3(at.east, upM, -at.north);

/** The corners of a thing on a roof: a tank or a stair room stands over all else. */
export const thingCorners = ({ at, width, depth, footM, height }: ObjectShown): Vector3[] => {
  const reach = Math.max(width, depth) / 2;
  return [-reach, reach].flatMap((east) =>
    [-reach, reach].map((north) =>
      pointOf({ east: at.east + east, north: at.north + north }, footM + height),
    ),
  );
};

/** The way to a turn over the ground, from the house to the one who looks. */
const wayOf = (turn: number) => new Vector3(Math.sin(turn), 0, Math.cos(turn));

/** How much of the picture the trees and the buildings next to the house take before it, from one side. */
function beforeIt(turn: number, house: readonly Vector3[], things: readonly ObjectShown[]) {
  const way = wayOf(turn);
  const right = new Vector3(way.z, 0, -way.x);
  const across = house.map((corner) => corner.dot(right));
  const [least, most] = [Math.min(...across), Math.max(...across)];
  const face = Math.max(...house.map((corner) => corner.dot(way)));
  return things.reduce((sum, { roof, at, width, depth, height }) => {
    const middle = pointOf(at, 0);
    const reach = Math.max(width, depth) / 2;
    const off = middle.dot(way) - face;
    if (roof !== null || off < -reach) return sum;
    const aside = middle.dot(right);
    const wide = Math.min(most, aside + reach) - Math.max(least, aside - reach);
    // The farther before the house a thing stands, the lower in the picture it is.
    return sum + (Math.max(0, wide) * height) / (1 + Math.max(0, off));
  }, 0);
}

const middleOf = (points: readonly Vector3[]) =>
  points
    .reduce((sum, point) => sum.add(point), new Vector3())
    .divideScalar(Math.max(1, points.length));

const rowMiddle = ({ model }: Row) => middleOf(model.panels.map(({ at }) => pointOf(at, at.up)));

/** The row that the house is looked at by: of the longest ones, the one in the middle. */
function chiefRowOf(rows: readonly Row[]): Row | null {
  const most = Math.max(0, ...rows.map(({ model }) => model.panels.length));
  const longest = most === 0 ? [] : rows.filter(({ model }) => model.panels.length === most);
  const middle = middleOf(longest.map(rowMiddle));
  const off = (row: Row) => rowMiddle(row).distanceToSquared(middle);
  return longest.reduce<Row | null>(
    (best, row) => (best === null || off(row) < off(best) ? row : best),
    null,
  );
}

/** The corners of the panels in the middle of a row. */
export function middlePanels(row: Row): Vector3[] {
  const { model, size } = row;
  const middle = rowMiddle(row);
  const near = [...model.panels].sort(
    (one, other) =>
      pointOf(one.at, one.at.up).distanceToSquared(middle) -
      pointOf(other.at, other.at.up).distanceToSquared(middle),
  );
  const reach = Math.max(size.alongM, size.upM) / 2;
  return near
    .slice(0, CLOSE_PANELS)
    .flatMap(({ at }) =>
      [-reach, reach].flatMap((east) =>
        [-reach, reach].map((north) =>
          pointOf({ east: at.east + east, north: at.north + north }, at.up),
        ),
      ),
    );
}

export interface HouseStood {
  /** The whole building with all on it, corner by corner. */
  readonly tops: SceneFit['tops'];
  readonly rows: readonly Row[];
  readonly things: readonly ObjectShown[];
}

/** All the corners the pictures hold: the building's, and those of what stands on its roofs. */
const cornersOf = ({ tops = [], things }: HouseStood): readonly Vector3[] => [
  ...tops.map((top) => pointOf(top, top.upM)),
  ...things.filter(({ roof }) => roof !== null).flatMap(thingCorners),
];

/** Which side of the way the panels look the camera stands: the one where less stands before the house. */
function sideOf(stood: HouseStood): { readonly facing: number; readonly side: 1 | -1 } {
  const house = cornersOf(stood);
  const facing = facingOf(chiefRowOf(stood.rows));
  const [one, other] = [CORNER_TURN, -CORNER_TURN].map((turn) =>
    beforeIt(facing + turn, house, stood.things),
  );
  return { facing, side: (other ?? 0) < (one ?? 0) ? -1 : 1 };
}

/** The sun of the pictures: from the camera's side of the house, whatever the hour they are taken at. */
export function houseSunOf(stood: HouseStood): SceneLightView {
  const { facing, side } = sideOf(stood);
  const turn = facing + side * (CORNER_TURN + shotSun.turn);
  return sceneLightViewOf({
    azimuthDegrees: shotSun.southDegrees - turn * MathUtils.RAD2DEG,
    elevationDegrees: shotSun.elevationDegrees,
  });
}

/** The ground where the pictures' shadows fall: the scene's own, or as wide as a house that is larger. */
export function houseShadeOf({ tops = [] }: HouseStood, room: ShadowBox): ShadowBox {
  const far = tops.map(({ east, north }) =>
    Math.max(Math.abs(east - room.east), Math.abs(north - room.north)),
  );
  return { ...room, halfM: Math.max(room.halfM, ...far) };
}

export interface Aim {
  readonly frame: Frame;
  readonly pose: Pose;
  readonly points: readonly Vector3[];
}

/** North is up in what is seen from straight above. */
const ABOVE: Pose = { turn: 0, tilt: 0 };

/** What each picture is of, and from where; `null` with no house. */
export function houseAimsOf(stood: HouseStood): Readonly<Record<HousePicture, Aim>> | null {
  if (stood.tops === undefined || stood.tops.length === 0) return null;
  const house = cornersOf(stood);
  const row = chiefRowOf(stood.rows);
  const { facing, side } = sideOf(stood);
  const turn = facing + side * CORNER_TURN;
  const corner = { turn, tilt: VIEW_TILT_3D };
  return {
    cover: { frame: FRAME.cover, pose: corner, points: house },
    whole: { frame: FRAME.whole, pose: corner, points: house },
    top: { frame: FRAME.top, pose: ABOVE, points: house },
    close: {
      frame: FRAME.close,
      pose: { turn, tilt: CLOSE_TILT_DEGREES * MathUtils.DEG2RAD },
      points: row === null ? house : middlePanels(row),
    },
  };
}

/** The same for a picture of the sun on the panels: the whole house from straight above, in each of them alike. */
export function sunAimOf<Picture extends SunPicture>(
  stood: HouseStood,
  picture: Picture,
): Readonly<Record<Picture, Aim>> | null {
  if (stood.tops === undefined || stood.tops.length === 0) return null;
  const frame = picture === 'sun_year' ? YEAR_FRAME : HOUR_FRAME;
  const aim: Aim = { frame, pose: ABOVE, points: cornersOf(stood) };
  return { [picture]: aim } as Record<Picture, Aim>;
}

/** The house itself, for the one who turns it: from the side its pictures are taken from; `null` with no house. */
export function houseFactsOf(
  stood: HouseStood,
): Pick<House3dFacts, 'turn' | 'middle' | 'reachM'> | null {
  if (stood.tops === undefined || stood.tops.length === 0) return null;
  const tops = cornersOf(stood);
  const corners = [...tops, ...tops.map(({ x, z }) => new Vector3(x, 0, z))];
  const middle = new Box3().setFromPoints(corners).getCenter(new Vector3());
  const { facing, side } = sideOf(stood);
  return {
    turn: facing + side * CORNER_TURN,
    middle: { east: middle.x, north: -middle.z, up: middle.y },
    reachM: Math.max(...corners.map((corner) => corner.distanceTo(middle))),
  };
}

/** The room one way of a picture: how far each side of it reaches, per metre before the camera. */
interface Reach {
  readonly low: number;
  readonly high: number;
}

/** Along one way of the picture: how near the camera may stand for all points to lie in the reach, and where. */
function stoodAlong(
  points: readonly { readonly at: number; readonly near: number }[],
  { low, high }: Reach,
) {
  const most = Math.max(...points.map(({ at, near }) => at + high * near));
  const least = Math.min(...points.map(({ at, near }) => at - low * near));
  return {
    nearest: (most - least) / (low + high),
    at: (back: number) => (most - high * back + (least + low * back)) / 2,
  };
}

/** The camera put where the picture holds all of what it is of, as large as its room lets it stand. */
export function aimAt(camera: PerspectiveCamera, { frame, pose, points }: Aim) {
  const { widthPx, heightPx, over, under, beside } = frame;
  const { turn, tilt } = pose;
  const back = new Vector3(
    Math.sin(turn) * Math.sin(tilt),
    Math.cos(tilt),
    Math.cos(turn) * Math.sin(tilt),
  );
  const right = new Vector3(Math.cos(turn), 0, -Math.sin(turn));
  const up = back.clone().cross(right);
  const high = Math.tan((fieldOfView() / 2) * MathUtils.DEG2RAD);
  const wide = (high * widthPx) / heightPx;
  const near = points.map((point) => point.dot(back));
  const across = stoodAlong(
    points.map((point, i) => ({ at: point.dot(right), near: near[i] ?? 0 })),
    { low: wide * (1 - 2 * beside), high: wide * (1 - 2 * beside) },
  );
  const along = stoodAlong(
    points.map((point, i) => ({ at: point.dot(up), near: near[i] ?? 0 })),
    { low: high * (1 - 2 * under), high: high * (1 - 2 * over) },
  );
  const off = Math.max(across.nearest, along.nearest);
  camera.fov = fieldOfView();
  camera.aspect = widthPx / heightPx;
  camera.position
    .copy(right)
    .multiplyScalar(across.at(off))
    .addScaledVector(up, along.at(off))
    .addScaledVector(back, off);
  camera.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(right, up, back));
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const distance = off - (Math.min(...near) + Math.max(...near)) / 2;
  return { distance, tilt, looked: camera.position.clone().addScaledVector(back, -distance) };
}

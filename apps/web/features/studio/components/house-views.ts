import {
  type ObjectShown,
  type PanelRowShown,
  type SafetyDrawn,
  type SceneLightView,
  sceneLightViewOf,
} from '@raylinea/data/react';
import type { HouseView, RoofScene } from '@raylinea/domain';
import { HOUSE_VIEW_PX } from '@raylinea/domain/studio-kernel';
import type { ThemePalette } from '@raylinea/theme';
import type { RootState } from '@react-three/fiber';
import {
  type Material,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Plane,
  ShadowMaterial,
  Vector3,
} from 'three';
import type { ShotLook } from './house-shoot';
import { type Aim, middlePanels, pointOf, shotSun, thingCorners } from './house-shots';
import { plasterRoughness, roofDressed, sceneParts } from './scene-parts';

/**
 * The pictures of the drawings (`HouseView`): the house with all that is built on it, on plain white. What the studio
 * lays round it, and Google's map on its roofs, is in none of them.
 */

export interface ViewsStood {
  readonly roofs: Pick<RoofScene, 'prisms' | 'faces'>;
  readonly rows: readonly PanelRowShown[];
  readonly things: readonly ObjectShown[];
  readonly rods: SafetyDrawn['rods'];
}

/** The room round the house in its picture: the sheet has a line round it. */
const FRAME = {
  ...{ widthPx: HOUSE_VIEW_PX.wide, heightPx: HOUSE_VIEW_PX.high },
  ...{ over: 0.07, under: 0.07, beside: 0.05 },
};

const isLa = ({ kind }: ObjectShown) => kind === 'lightning_arrester';

/** What of the things is of the plant: all that stands on a roof, and an LA beside the house. No tree, no neighbour. */
export const thingsInViews = (things: readonly ObjectShown[]): readonly ObjectShown[] =>
  things.filter((thing) => thing.roof !== null || isLa(thing));

/** The mast of each LA, as a rod on a roof is: its model's own is too thin for a picture of the whole house. */
export const mastsOf = (things: readonly ObjectShown[]): SafetyDrawn['rods'] =>
  things.filter(isLa).map(({ id, at, footM, height }) => ({
    ...{ id, at: { ...at, up: footM }, heightM: height, picked: false },
  }));

function roofPoints({ prisms, faces }: ViewsStood['roofs'], wanted: ReadonlySet<number>) {
  const walls = prisms
    .filter(({ roof }) => wanted.has(roof))
    .flatMap(({ outer, footM, topM, rise }) =>
      outer.flatMap((at, i) => [footM, topM].map((upM) => pointOf(at, upM + (rise?.[i] ?? 0)))),
    );
  const tops = faces
    .filter(({ roof }) => wanted.has(roof))
    .flatMap(({ corners }) => corners.map((at) => pointOf(at, at.up)));
  return [...walls, ...tops];
}

/** A row from the feet of its legs to the far corners of its panels. */
function rowPoints({ model, size }: PanelRowShown): readonly Vector3[] {
  const reach = Math.max(size.alongM, size.upM) / 2;
  const panels = model.panels.flatMap(({ at }) =>
    [-reach, reach].flatMap((east) =>
      [-reach, reach].map((north) =>
        pointOf({ east: at.east + east, north: at.north + north }, at.up),
      ),
    ),
  );
  const legs = model.legs.flatMap((leg) => [pointOf(leg, leg.footM), pointOf(leg, leg.headM)]);
  return [...panels, ...legs];
}

type Parts = HouseView['holds'];

const rowsIn = ({ rows }: Parts, stood: ViewsStood) =>
  stood.rows.filter(({ id }) => rows.includes(id));

const thingsOn = ({ roofs }: Parts, stood: ViewsStood) =>
  stood.things.filter(({ roof }) => roof !== null && roofs.includes(roof));

/** Where the camera stands for a view; it throws where nothing of what the view holds stands in the scene. */
export function viewAimOf({ turn, tilt, holds, alone, shows }: HouseView, stood: ViewsStood): Aim {
  const whole = shows.is === 'corner' && alone === null;
  const beside = whole ? stood.things.filter((thing) => thing.roof === null && isLa(thing)) : [];
  const rods = whole ? stood.rods.map(({ at, heightM }) => pointOf(at, at.up + heightM)) : [];
  const points = [
    ...roofPoints(stood.roofs, new Set(holds.roofs)),
    ...rowsIn(holds, stood).flatMap(shows.is === 'close' ? middlePanels : rowPoints),
    ...[...thingsOn(holds, stood), ...beside].flatMap(thingCorners),
    ...rods,
  ];
  if (points.length === 0) throw new Error('Nothing of this view stands in the scene.');
  return { frame: FRAME, pose: { turn, tilt }, points };
}

/** The sun of a view: past the camera's shoulder, so both sides of the house that show are lit. */
export const viewSunOf = ({ turn }: HouseView): SceneLightView =>
  sceneLightViewOf({
    azimuthDegrees: shotSun.southDegrees - (turn + shotSun.turn) * MathUtils.RAD2DEG,
    elevationDegrees: shotSun.elevationDegrees,
  });

/** The sides of the room that a building alone is cut out of, the same number for each: the graphics are made ready once. */
const CUT_SIDES = 8;
/** Past its walls and panels: what hangs on a wall is of the building too. */
const CUT_ROOM_M = 0.4;

/** Upright planes round a building, along its longest wall: what lies past them is of another one. */
function planesRound(parts: Parts, stood: ViewsStood): Plane[] {
  const roofs = new Set(parts.roofs);
  const points = [
    ...roofPoints(stood.roofs, roofs),
    ...rowsIn(parts, stood).flatMap(rowPoints),
    ...thingsOn(parts, stood).flatMap(thingCorners),
  ];
  const walls = stood.roofs.prisms
    .filter(({ roof }) => roofs.has(roof))
    .flatMap(({ outer }) => outer.map((from, i) => ({ from, to: outer[(i + 1) % outer.length] })))
    .map(({ from, to = from }) => pointOf(to, 0).sub(pointOf(from, 0)));
  const longest = walls.reduce(
    (most, wall) => (wall.lengthSq() > most.lengthSq() ? wall : most),
    new Vector3(1, 0, 0),
  );
  return Array.from({ length: CUT_SIDES }, (_, i) => {
    const inward = longest.clone().normalize();
    inward.applyAxisAngle(new Vector3(0, 1, 0), (i * 2 * Math.PI) / CUT_SIDES);
    const least = points.reduce((most, point) => Math.min(most, point.dot(inward)), Infinity);
    return new Plane(inward, CUT_ROOM_M - least);
  });
}

/** Cuts all that is drawn of `parts`, and the shade it casts, at these planes. The ground that takes the shade is whole. */
function cutAt(parts: readonly Object3D[], clippingPlanes: Plane[]): () => void {
  const cut = new Set<Material>();
  for (const part of parts)
    part.traverse((one) => {
      if (!('material' in one)) return;
      for (const material of [one.material].flat() as Material[])
        if (!(material instanceof ShadowMaterial)) cut.add(material);
    });
  for (const material of cut) Object.assign(material, { clippingPlanes, clipShadows: true });
  return () => {
    for (const material of cut)
      Object.assign(material, { clippingPlanes: null, clipShadows: false });
  };
}

/** Shows, of the parts right under `parent`, only those that `keeps`; gives the way back. */
function onlyShown(parent: Object3D, keeps: (part: Object3D) => boolean): () => void {
  const hidden = parent.children.filter((part) => part.visible && !keeps(part));
  for (const part of hidden) part.visible = false;
  return () => {
    for (const part of hidden) part.visible = true;
  };
}

const holdsPart = (part: Object3D, names: readonly string[]) =>
  names.some((name) => part.getObjectByName(name) !== undefined);

/** A roof that wears the map is plaster in the views, as one with no map is. */
function inPlaster(roofs: Object3D, plaster: MeshStandardMaterial): () => void {
  const back: (() => void)[] = [];
  roofs.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const { material, visible } = part;
    if (part.name === roofDressed.photo) part.material = plaster;
    else if (part.name === roofDressed.photoShade) part.visible = false;
    else return;
    back.push(() => Object.assign(part, { material, visible }));
  });
  return () => {
    for (const undo of back) undo();
  };
}

/** How the scene is dressed for a view while it is drawn: the plant alone, on white. */
export function viewLookOf(
  { shows, alone }: HouseView,
  { scene, gl }: RootState,
  own: Object3D,
  stood: ViewsStood,
  palette: ThemePalette,
): ShotLook {
  return {
    air: palette['scene-mark'],
    dress: () => {
      const site = scene.getObjectByName(sceneParts.site);
      const roofs = scene.getObjectByName(sceneParts.roofs);
      const panels = scene.getObjectByName(sceneParts.panels);
      if (site === undefined || roofs === undefined || panels === undefined)
        throw new Error('No house stands in the scene.');
      const planes = alone === null ? null : planesRound(alone, stood);
      const plaster = new MeshStandardMaterial({
        ...{ color: palette['scene-wall'], roughness: plasterRoughness },
      });
      const undo = [
        onlyShown(scene, (part) => part === own || part === site),
        onlyShown(site, (part) => holdsPart(part, [sceneParts.roofs, sceneParts.panels])),
        onlyShown(panels, (part) => shows.is !== 'steel' || part.name !== sceneParts.panelRows),
        inPlaster(roofs, plaster),
        ...(planes === null ? [] : [cutAt([site, own], planes)]),
        () => plaster.dispose(),
      ];
      gl.localClippingEnabled = planes !== null;
      return () => {
        gl.localClippingEnabled = false;
        for (const back of undo) back();
      };
    },
  };
}

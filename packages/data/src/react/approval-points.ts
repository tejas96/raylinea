import {
  cableNamed,
  type ModelPoint,
  type PanelAt,
  panelKey,
  panelsOfRuns,
  type RoofScene,
  type StudioDocument,
} from '@raylinea/domain';
import type { ObjectShown } from './objects-screen-view';
import type { PanelRowShown } from './panel-row-shown';
import { panelSpotsOf } from './panel-spots';
import type { WiringDrawn } from './wiring-drawn';

/** The house as it is drawn now, where a thing named by a sign is looked for. */
export interface HouseDrawn {
  readonly document: StudioDocument;
  readonly scene: RoofScene;
  readonly rows: readonly PanelRowShown[];
  /** The things on the roofs and on the ground. */
  readonly objects: readonly ObjectShown[];
  readonly wiring: WiringDrawn;
}

/** The name of a case beside the inverters in a note: a battery and the meter each have a cable of the same name. */
export const caseNameOf = (key: string): string => `case:${key}`;

/** The panels of the rows by their keys, worked out once: a drawn row is never changed in place. */
const SPOTS = new WeakMap<readonly PanelRowShown[], ReturnType<typeof panelSpotsOf>>();
function spotsOf(rows: readonly PanelRowShown[]) {
  const kept = SPOTS.get(rows) ?? panelSpotsOf(rows);
  SPOTS.set(rows, kept);
  return kept;
}

/** The string, the inverter or the battery that a cable starts at: where a cable is not drawn, that is looked at. */
function startOf(cable: string): string | null {
  const named = cableNamed(cable);
  switch (named?.of) {
    case 'string':
      return named.string;
    case 'box':
    case 'board':
    case 'combiner':
    case 'way':
      return named.box;
    case 'battery':
      return caseNameOf(`battery:${named.joins}`);
    default:
      return null;
  }
}

/**
 * Where the things of a sign's line stand on the house: panel rows, strings, inverters, cables, walkways,
 * roofs and the things on them by their names. A thing that is gone since has no place.
 */
export function pointsOfThings(
  things: readonly string[],
  { document, scene, rows, objects, wiring }: HouseDrawn,
): readonly ModelPoint[] {
  const topOf = (roof: string) =>
    scene.levels[document.roofs.findIndex(({ id }) => id === roof)]?.topM ?? 0;
  const panels = (all: readonly PanelAt[]) =>
    all.flatMap((at) => spotsOf(rows).get(panelKey(at))?.at ?? []);
  type Points = readonly ModelPoint[] | undefined;
  const ofPanels = (name: string): Points =>
    rows.find(({ id }) => id === name)?.model.panels.map(({ at }) => at);
  const ofString = (name: string): Points => {
    const string = document.wiring?.strings.find(({ id }) => id === name);
    return string && panels(panelsOfRuns(string.runs));
  };
  const ofCase = (name: string): Points => {
    const { pose } =
      wiring.boxes.find(({ id }) => id === name) ??
      wiring.things.find(({ key }) => caseNameOf(key) === name) ??
      {};
    return pose && [pose.middle];
  };
  const ofWalk = (name: string): Points => {
    const walk = document.steel?.walks?.find(({ id }) => id === name);
    return walk?.line.map((at) => ({ ...at, up: topOf(walk.on) }));
  };
  const ofRoof = (name: string): Points =>
    document.roofs.find(({ id }) => id === name)?.corners.map((at) => ({ ...at, up: topOf(name) }));
  const ofObject = (name: string): Points => {
    const thing = objects.find(({ id }) => id === name);
    return thing && [{ ...thing.at, up: thing.footM + thing.height }];
  };
  const ofCable = (name: string): Points => {
    const ways = wiring.cables.filter(({ cable }) => cable === name);
    return ways.length === 0 ? undefined : ways.flatMap(({ points }) => points);
  };
  const drawn = [ofPanels, ofString, ofCase, ofWalk, ofRoof, ofObject, ofCable];
  const one = (name: string): readonly ModelPoint[] => {
    for (const of of drawn) {
      const points = of(name);
      if (points !== undefined) return points;
    }
    const start = startOf(name);
    return start === null ? [] : one(start);
  };
  return things.flatMap(one);
}

/** The bearing of the first of these things that is a case on a wall outside. */
export function faceOfThings(
  things: readonly string[],
  { wiring: { boxes, things: cases } }: HouseDrawn,
): number | null {
  const named = [
    ...boxes.map(({ id, pose }) => ({ id, pose })),
    ...cases.map(({ key, pose }) => ({ id: caseNameOf(key), pose })),
  ];
  const met = named.find(({ id, pose }) => things.includes(id) && !pose.inside);
  return met?.pose.faceDeg ?? null;
}

/** The middle of some places, at the height of the highest: where their mark stands. */
export function middleOfPoints(points: readonly ModelPoint[]): ModelPoint | null {
  if (points.length === 0) return null;
  const sum = points.reduce(
    (was, { east, north, up }) => ({
      east: was.east + east,
      north: was.north + north,
      up: Math.max(was.up, up),
    }),
    { east: 0, north: 0, up: Number.NEGATIVE_INFINITY },
  );
  return { east: sum.east / points.length, north: sum.north / points.length, up: sum.up };
}

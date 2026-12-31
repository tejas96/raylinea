import type { PanelRowShown, WeatherDrawn } from '@raylinea/data/react';
import type { ModelPoint } from '@raylinea/domain';
import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three';
import { type ScenePoint, sceneAt } from './scene-point';

/**
 * The weather's shapes in the scene: the wind's ring of sides round the
 * roofs, its arrows over them, a storm's arrows from every side, the edge strips, the water's arrows,
 * and the snow on each panel. A world point is east, north and up from the pin; the scene's is east,
 * up and south.
 */

export type Point3 = ScenePoint;

export const sceneOf = (at: ModelPoint): Point3 => sceneAt(at.east, at.north, at.up);

const HALF_TURN_DEG = 180;
const FULL_TURN_DEG = 360;
const DEG = Math.PI / HALF_TURN_DEG;
const HALF = 0.5;
/** Numbers to a point in a list. */
const XYZ = 3;
/** A side of the wind clockwise from north, as a way on the ground: east, north. */
const wayOf = (deg: number): [number, number] => [Math.sin(deg * DEG), Math.cos(deg * DEG)];

/** An arrowhead's two strokes stand this far off its shaft, each side. */
const HEAD_TURN_DEG = 28;
const HEAD_TURN = HEAD_TURN_DEG * DEG;

/** An arrow as three strokes: its shaft, and the two strokes of its head at `to`. */
export function arrowOf(from: Point3, to: Point3, headM: number): Point3[] {
  const back = new Vector3(from[0] - to[0], 0, from[2] - to[2]);
  if (back.lengthSq() === 0) return [];
  back.setLength(headM);
  const up = new Vector3(0, 1, 0);
  const head = (turn: number): Point3 => {
    const stroke = back.clone().applyAxisAngle(up, turn);
    return [to[0] + stroke.x, to[1] + stroke.y, to[2] + stroke.z];
  };
  return [from, to, to, head(HEAD_TURN), to, head(-HEAD_TURN)];
}

/** A point `along` the wind's way from the middle, `across` square to it, `up` over the roofs. */
function round(middle: ModelPoint, deg: number, along: number, across: number, up = 0): Point3 {
  const [e, n] = wayOf(deg);
  return sceneOf({
    east: middle.east + e * along + n * across,
    north: middle.north + n * along - e * across,
    up: middle.up + up,
  });
}

/** Two layers of arrows, five in each, blowing over the roofs from the side looked at (`W01`). */
const BLOW = { each: 5, lowM: 1.4, highM: 2.6, wide: 1.1, start: 0.75, long: 0.35 } as const;
/**
 * Each arrow steps back from the start and takes its own share of the length, so they read as moving
 * air, not a grid: a step of this share of the reach, up to `steps` of them, and a length from
 * `longLeast` up in `longStep`s; then how much an arrow falls, and its head, of its length.
 */
const STAGGER = {
  spread: 3,
  steps: 4,
  step: 0.17,
  longLeast: 0.8,
  longStep: 0.1,
  longSteps: 5,
  dropM: 0.15,
  head: 0.25,
  headMostM: 1,
} as const;

export function windArrowsOf({ middle, reachM, rose }: WeatherDrawn): Point3[] {
  const side = rose?.sides[rose.side];
  if (side === undefined) return [];
  const out: Point3[] = [];
  [BLOW.lowM, BLOW.highM].forEach((height, layer) => {
    for (let i = 0; i < BLOW.each; i += 1) {
      const across = ((i + layer * HALF) / (BLOW.each - 1) - HALF) * BLOW.wide * reachM;
      const back = (i * STAGGER.spread + layer) % STAGGER.steps;
      const share =
        STAGGER.longLeast +
        ((i * STAGGER.spread + layer + layer) % STAGGER.longSteps) * STAGGER.longStep;
      const start = reachM * (BLOW.start - back * STAGGER.step);
      const long = reachM * BLOW.long * share;
      const from = round(middle, side.deg, start, across, height);
      const to = round(middle, side.deg, start - long, across, height - STAGGER.dropM);
      out.push(...arrowOf(from, to, Math.min(STAGGER.headMostM, long * STAGGER.head)));
    }
  });
  return out;
}

/** Sixteen arrows from every side, toward the roofs (`W02`, `W03`): a storm's wind turns as it passes. */
const STORM = { sides: 16, from: 1.45, to: 1.05, up: 0.4, head: 0.06 } as const;

export function stormArrowsOf({ middle, reachM }: WeatherDrawn): Point3[] {
  return Array.from({ length: STORM.sides }, (_, i) => {
    const deg = (i * FULL_TURN_DEG) / STORM.sides;
    const from = round(middle, deg, reachM * STORM.from, 0, STORM.up);
    const to = round(middle, deg, reachM * STORM.to, 0, STORM.up);
    return arrowOf(from, to, reachM * STORM.head);
  }).flat();
}

/** A petal's inner and outer half widths, and its length at no hours and for each one in 100. */
const PETAL = { inner: 0.075, outer: 0.11, least: 0.08, perShare: 0.022 } as const;

/** The wind's sides as petals round the roofs, longer where more hours come from (`W01`). */
export function petalsOf({ middle, reachM, rose }: WeatherDrawn, picked: boolean): BufferGeometry {
  const points: number[] = [];
  rose?.sides.forEach(({ deg, share }, i) => {
    if ((i === rose.side) !== picked) return;
    const out = reachM * (1 + PETAL.least + share * PETAL.perShare);
    const corners = [
      round(middle, deg, reachM, -reachM * PETAL.inner),
      round(middle, deg, out, -reachM * PETAL.outer),
      round(middle, deg, out, reachM * PETAL.outer),
      round(middle, deg, reachM, reachM * PETAL.inner),
    ];
    points.push(...quadOf(corners));
  });
  return geometryOf(points);
}

/**
 * How far from the roofs' middle the weather draws round them: the wind's longest petal to its outer
 * corner (`W01`), or where a storm's arrows start (`W02`); 0 for a chip that draws nothing round them.
 * The camera keeps all of it in the room over the caption.
 */
export function weatherRoundM({ on, reachM, rose }: WeatherDrawn): number {
  if (on === 'wind' && rose !== null) {
    const most = Math.max(0, ...rose.sides.map((side) => side.share));
    return Math.hypot(reachM * (1 + PETAL.least + most * PETAL.perShare), reachM * PETAL.outer);
  }
  return on === 'storms' ? reachM * STORM.from : 0;
}

/** Points round the ring the camera frames, on a circle drawn round it. */
const ROUND_POINTS = 16;

/** Points on a circle round all the weather draws round the roofs, at their top; none for no ring. */
export function weatherRoundTops(
  drawn: WeatherDrawn,
): readonly { readonly east: number; readonly north: number; readonly upM: number }[] {
  const roundM = weatherRoundM(drawn);
  if (roundM === 0) return [];
  // Each point stands out far enough that the lines between them pass round the circle.
  const outM = roundM / Math.cos(Math.PI / ROUND_POINTS);
  const { middle } = drawn;
  return Array.from({ length: ROUND_POINTS }, (_, i) => {
    const [e, n] = wayOf((i * FULL_TURN_DEG) / ROUND_POINTS);
    return { east: middle.east + e * outM, north: middle.north + n * outM, upM: middle.up };
  });
}

/** A four-cornered piece as two triangles. */
const quadOf = ([a, b, c, d]: readonly Point3[]): number[] =>
  a === undefined || b === undefined || c === undefined || d === undefined
    ? []
    : [...a, ...b, ...c, ...a, ...c, ...d];

const geometryOf = (points: readonly number[]): BufferGeometry => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, XYZ));
  geometry.computeVertexNormals();
  return geometry;
};

/** The edge strips lying on their roofs (`W04`). */
export const stripsOf = ({ strips }: WeatherDrawn): BufferGeometry =>
  geometryOf(strips.flatMap((corners) => quadOf(corners.map(sceneOf))));

/** A water arrow's head: this share of its length, at most this long, m. */
const FLOW_HEAD = { share: 0.35, mostM: 0.3 } as const;
/** The growth's arrows: their heads, of their length. */
const GROWS_HEAD = 0.4;

/** The water's arrows on the roofs, to the drains (`W05`). */
export const flowsOf = ({ flows }: WeatherDrawn): Point3[] =>
  flows.flatMap(([from, to]) => {
    const [a, b] = [sceneOf(from), sceneOf(to)];
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    return arrowOf(a, b, Math.min(FLOW_HEAD.mostM, long * FLOW_HEAD.share));
  });

/** The longest bar and an arrow out of each end, the way it grows (`W06`). */
export function barArrowsOf(bar: NonNullable<WeatherDrawn['bar']>, outM: number): Point3[] {
  const [a, b] = [sceneOf(bar.from), sceneOf(bar.to)];
  const way = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  const past = (from: Point3, sign: number): Point3 => [
    from[0] + way.x * outM * sign,
    from[1] + way.y * outM * sign,
    from[2] + way.z * outM * sign,
  ];
  const head = outM * GROWS_HEAD;
  return [...arrowOf(b, past(b, 1), head), ...arrowOf(a, past(a, -1), head)];
}

/** A slab of snow on each panel, as deep as the deepest snow measured (`W07`). */
export function snowMatricesOf(rows: readonly PanelRowShown[], depthM: number): Matrix4[] {
  return rows.flatMap((row) => {
    const bases = row.model.sides.map((side) => {
      const toScene = (way: { east: number; north: number; up: number }) =>
        new Vector3(way.east, way.up, -way.north);
      return {
        along: toScene(side.along).multiplyScalar(row.size.alongM),
        up: toScene(side.up).multiplyScalar(row.size.upM),
        normal: toScene(side.normal).normalize(),
      };
    });
    return row.model.panels.flatMap(({ at, side }) => {
      const base = bases[side];
      if (base === undefined) return [];
      const middle = new Vector3(...sceneOf(at)).addScaledVector(base.normal, depthM * HALF);
      return [
        new Matrix4()
          .makeBasis(base.along, base.normal.clone().multiplyScalar(depthM), base.up)
          .setPosition(middle),
      ];
    });
  });
}

/** Where the snow's depth is written: over the first panel's snow. */
export function snowMarkAt(rows: readonly PanelRowShown[], depthM: number): Point3 | null {
  const row = rows[0];
  const panel = row?.model.panels[0];
  const side = panel === undefined ? undefined : row?.model.sides[panel.side];
  if (panel === undefined || side === undefined) return null;
  const [x, y, z] = sceneOf(panel.at);
  return [
    x + side.normal.east * depthM,
    y + side.normal.up * depthM,
    z - side.normal.north * depthM,
  ];
}

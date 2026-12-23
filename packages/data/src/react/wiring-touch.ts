import type {
  BoxId,
  CableName,
  EarthPitStands,
  GroundPoint,
  InHand,
  ModelPoint,
  PanelAt,
  ScreenPoint,
  StandSize,
  Touched,
  WiredPose,
} from '@raylinea/domain';
import { panelNear } from './panel-hit';
import type { PanelRowShown } from './panel-row-shown';
import { pxFromLine } from './steel-pick';
import type { CableDot, WiringDrawn } from './wiring-drawn';
import type { WiringMarkSaid } from './wiring-mark';
import { overCase, overPit } from './wiring-marks';
import type { WiringPress } from './wiring-pressing';

/**
 * What a finger meets of the wiring (`T-M05-006`), by the maths and never by the meshes: an inverter, a
 * board or the meter, a white dot, a panel or a cable.
 */

export type WiringTouch =
  | { readonly of: 'dot'; readonly dot: CableDot; readonly middle: ScreenPoint }
  | { readonly of: 'pit'; readonly pit: EarthPitStands; readonly middle: ScreenPoint }
  | { readonly of: 'box'; readonly box: BoxId; readonly middle: ScreenPoint }
  | { readonly of: 'thing'; readonly thing: InHand; readonly middle: ScreenPoint }
  | { readonly of: 'home' }
  | { readonly of: 'panel'; readonly panel: PanelAt }
  | { readonly of: 'cable'; readonly cable: CableName };

/** Half of the smallest thing a finger must be able to touch. */
const HALF_PX = 22;
/** A cable is thinner than a finger, and lies on roofs a finger turns the view with. */
const CABLE_PX = 12;
/** A thing this far behind the wall or the roof met first is hidden by it. */
const BEHIND_M = 0.4;
const RADIANS = Math.PI / 180;
/** A sight that never comes down to the ground is read at this height. */
const SKY_M = 60;

/** A point as the view draws it: on the map in the top view. */
const seenAt = ({ screenOf, flat }: WiringPress, { east, north, up }: ModelPoint) =>
  screenOf(east, north, flat ? 0 : up);

const farIn3d = (a: ModelPoint, b: ModelPoint): number =>
  Math.hypot(a.east - b.east, a.north - b.north, a.up - b.up);

/** Whether the house stands before a point, seen along a press. */
function hidden({ sight, flat }: WiringPress, met: Touched | null, at: ModelPoint): boolean {
  if (flat || met === null) return false;
  const ground: GroundPoint | null = sight(0);
  const sky = ground === null ? sight(SKY_M) : null;
  const end = ground === null ? sky && { ...sky, up: SKY_M } : { ...ground, up: 0 };
  if (end === null) return false;
  return farIn3d(end, { ...met.at, up: met.upM }) > farIn3d(end, at) + BEHIND_M;
}

/** The middle of a case on the screen, and how far a press lies outside it. */
function caseSeen(press: WiringPress, { middle, faceDeg }: WiredPose, size: StandSize) {
  const face = faceDeg * RADIANS;
  const [sin, cos] = [Math.sin(face), Math.cos(face)];
  const [wide, high, deep] = [size.wideM / 2, size.highM / 2, size.deepM / 2];
  const signs = [-1, 1];
  const corners = signs.flatMap((w) =>
    signs.flatMap((h) =>
      signs.flatMap((d) => {
        const point = {
          east: middle.east + cos * w * wide + sin * d * deep,
          north: middle.north - sin * w * wide + cos * d * deep,
          up: middle.up + h * high,
        };
        return seenAt(press, point) ?? [];
      }),
    ),
  );
  const at = seenAt(press, middle);
  if (corners.length === 0 || at === null) return null;
  const xs = corners.map(({ x }) => x);
  const ys = corners.map(({ y }) => y);
  const half = {
    x: Math.max(HALF_PX, (Math.max(...xs) - Math.min(...xs)) / 2),
    y: Math.max(HALF_PX, (Math.max(...ys) - Math.min(...ys)) / 2),
  };
  const off = { x: Math.abs(press.at.x - at.x), y: Math.abs(press.at.y - at.y) };
  return { at, on: off.x <= half.x && off.y <= half.y, far: Math.hypot(off.x, off.y) };
}

/** The nearest of some to a press. */
function nearestOf<Item extends { readonly far: number }>(items: readonly Item[]): Item | null {
  return items.reduce<Item | null>(
    (best, item) => (best === null || item.far < best.far ? item : best),
    null,
  );
}

/** The nearest of some small marks under a finger, with its middle on the screen. */
function markTouched<Mark>(
  press: WiringPress,
  marks: readonly Mark[],
  atOf: (mark: Mark) => ModelPoint,
): { readonly mark: Mark; readonly middle: ScreenPoint } | null {
  const near = nearestOf(
    marks.flatMap((mark) => {
      const middle = seenAt(press, atOf(mark));
      if (middle === null) return [];
      return [{ mark, middle, far: Math.hypot(middle.x - press.at.x, middle.y - press.at.y) }];
    }),
  );
  return near === null || near.far > HALF_PX ? null : near;
}

function dotTouched(press: WiringPress, { dots, pits }: WiringDrawn): WiringTouch | null {
  const dot = markTouched(press, dots, ({ at }) => at);
  if (dot !== null) return { of: 'dot', dot: dot.mark, middle: dot.middle };
  const pit = markTouched(press, pits, ({ at }) => ({ ...at, up: 0 }));
  return pit === null ? null : { of: 'pit', pit: pit.mark, middle: pit.middle };
}

function caseTouched(
  press: WiringPress,
  { boxes, things, homes }: WiringDrawn,
  met: Touched | null,
): WiringTouch | null {
  const stands = [
    ...boxes.map(({ id, pose, size }) => ({ of: 'box' as const, box: id, pose, size })),
    // One that is only looked at is not the design's yet: nothing of it opens.
    ...things
      .filter(({ fresh }) => !fresh)
      .map(({ thing, pose, size }) => ({ of: 'thing' as const, thing, pose, size })),
    ...homes.map(({ pose, size }) => ({ of: 'home' as const, pose, size })),
  ];
  const near = nearestOf(
    stands.flatMap((one) => {
      const seen = caseSeen(press, one.pose, one.size);
      if (seen === null || !seen.on || hidden(press, met, one.pose.middle)) return [];
      return [{ one, middle: seen.at, far: seen.far }];
    }),
  );
  if (near === null) return null;
  const { one, middle } = near;
  if (one.of === 'home') return { of: 'home' };
  return one.of === 'box'
    ? { of: 'box', box: one.box, middle }
    : { of: 'thing', thing: one.thing, middle };
}

/** How far a press lies from a way on the screen, the pieces that the house hides left out. */
function farFromWay(
  press: WiringPress,
  points: readonly ModelPoint[],
  met: Touched | null,
): number {
  let best = Number.POSITIVE_INFINITY;
  for (const [i, start] of points.entries()) {
    const to = points[i + 1];
    if (to === undefined) break;
    const [a, b] = [seenAt(press, start), seenAt(press, to)];
    if (a === null || b === null) continue;
    const far = pxFromLine(press.at, a, b);
    if (far >= best) continue;
    const middle = {
      east: (start.east + to.east) / 2,
      north: (start.north + to.north) / 2,
      up: (start.up + to.up) / 2,
    };
    if (!hidden(press, met, middle)) best = far;
  }
  return best;
}

function cableTouched(
  press: WiringPress,
  { cables }: WiringDrawn,
  met: Touched | null,
): WiringTouch | null {
  const near = nearestOf(
    cables.map(({ cable, points }) => ({ cable, far: farFromWay(press, points, met) })),
  );
  return near === null || near.far > CABLE_PX ? null : { of: 'cable', cable: near.cable };
}

/** The middle of a case on the screen; `null` behind the eye. */
export const middleSeen = (press: WiringPress, { middle }: WiredPose): ScreenPoint | null =>
  seenAt(press, middle);

/** What it is, its middle, and the top its tag stands over. */
type Named = readonly [
  (
    | { readonly of: 'pit'; readonly pit: EarthPitStands }
    | { readonly of: 'box'; readonly box: BoxId }
    | { readonly of: 'thing'; readonly thing: InHand }
  ),
  ScreenPoint | null,
  ScreenPoint | null,
];

/** What a tag names, of the things in hand, with the middle that is carried. */
function namedBy(press: WiringPress, drawn: WiringDrawn, tag: WiringMarkSaid): Named | null {
  if (tag.of === 'pit') {
    const pit = drawn.pits.find(({ of }) => of === tag.earthed);
    if (pit === undefined) return null;
    return [{ of: 'pit', pit }, seenAt(press, { ...pit.at, up: 0 }), seenAt(press, overPit(pit))];
  }
  if (tag.of === 'box') {
    const box = drawn.boxes.find(
      ({ id, picked }) => picked && tag.boxes.some((named) => named.id === id),
    );
    if (box === undefined) return null;
    return [{ of: 'box', box: box.id }, middleSeen(press, box.pose), seenAt(press, overCase(box))];
  }
  if (tag.of !== 'thing') return null;
  const thing = drawn.things.find(({ picked, what }) => picked && what === tag.what);
  if (thing === undefined) return null;
  return [
    { of: 'thing', thing: thing.thing },
    middleSeen(press, thing.pose),
    seenAt(press, overCase(thing)),
  ];
}

/** A thing in hand is carried by its tag too: a small case is easier met by its name. */
function tagTouched(press: WiringPress, drawn: WiringDrawn): WiringTouch | null {
  const { tag } = press;
  const wants = tag?.of === 'pit' ? 'dig' : 'carry';
  if (tag === null || drawn.hand !== wants) return null;
  const [touch, middle, top] = namedBy(press, drawn, tag) ?? [null, null, null];
  if (touch === null || middle === null) return null;
  return { ...touch, middle: underTag(press, middle, top ?? middle) };
}

/** A finger on a tag is at most this far over the top of its thing, where no other tag pushed it up. */
const TAG_OVER_PX = 44;

/**
 * Where a thing held by its tag is carried: right under the finger's tag. In a crowd the tags stand in a
 * pile, and a thing carried so far below its own would land where nobody aimed.
 */
function underTag({ at }: WiringPress, middle: ScreenPoint, top: ScreenPoint): ScreenPoint {
  const most = Math.abs(middle.y - top.y) + TAG_OVER_PX;
  return { x: middle.x, y: at.y + Math.min(Math.max(middle.y - at.y, -most), most) };
}

/** What a press meets: the small things first, for they stand on what lies under them. */
export function wiringTouchOf(
  press: WiringPress,
  drawn: WiringDrawn,
  rows: readonly PanelRowShown[],
  met: Touched | null,
): WiringTouch | null {
  const small =
    tagTouched(press, drawn) ?? dotTouched(press, drawn) ?? caseTouched(press, drawn, met);
  if (small !== null) return small;
  // On a wall or a cable no panel is near enough to be meant: half a finger is the roof's own.
  const panel = panelNear(rows, press.sight, [], press.flat);
  if (panel !== null) return { of: 'panel', panel };
  const cable = cableTouched(press, drawn, met);
  if (cable !== null) return cable;
  const beside = panelNear(rows, press.sight, press.near, press.flat);
  return beside === null ? null : { of: 'panel', panel: beside };
}

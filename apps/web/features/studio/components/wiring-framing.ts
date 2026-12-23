import { type StudioScreen, type WiringFootShown, wiringPointsOf } from '@raylinea/data/react';
import type { ModelPoint } from '@raylinea/domain';
import { MathUtils } from 'three';
import type { Facing, GroundBox } from './camera-poses';

/** What the Wiring step asks the camera to look at (`T-M05-006`, boards `A1` to `A6`). */
export interface WiringFrame {
  readonly ask: object;
  /** `null`: the whole house. */
  readonly box: GroundBox | null;
  readonly upM: number | null;
  /** How far down from `upM` it reaches: a person's height at a wall; `null` for the house's own. */
  readonly dropM: number | null;
  /** `null`: from where the person looks now. */
  readonly facing: Facing | null;
  /** All of the box lies in the room, its near side too, which shows larger. */
  readonly whole: boolean;
  /** Asked for by its name in a list: the camera goes to it, also from a view of the person's own. */
  readonly named: boolean;
}
export type Frame = Omit<WiringFrame, 'ask'>;
export const noFrame: Frame = {
  ...{ box: null, upM: null, dropM: null, facing: null, whole: false },
  named: false,
};

const RADIANS = MathUtils.DEG2RAD;
/** From before a wall, and from the side of the house an inverter stands at: how far to its side, how far down. */
const LOOK = {
  near: { asideDeg: 14, tiltDeg: 76 },
  house: { asideDeg: 42, tiltDeg: 48 },
  move: { asideDeg: 24, tiltDeg: 58 },
  roof: { asideDeg: 0, tiltDeg: 42 },
} as const;
/** Panels lean more to one side than to another from this on: about 5 degrees of tilt. */
const LEANS = 0.1;
/** The wall shown each side of an inverter, over its middle for its tag, and under it for its cables. */
const WALL_ROOM_M = 1.3;
const WALL_OVER_M = 0.6;
const WALL_UNDER_M = 0.9;
/** Inverters farther than this from the first are not in one look with it. */
const TOGETHER_M = 8;
/** The wall shown round the place in blue: enough of the house to know where it is. */
const HOME_ROOM_M = 4;
/** The wall and the ground round a thing in hand: far enough to carry it to, near enough to take hold of. */
const MOVE_ROOM_M = 10;
/** The ground shown round all of it, round a string's panels, and round the earth pits. */
const HOUSE_ROOM_M = 2;
/** A meter this near to the panels and the inverters is in one look with them. */
const METER_NEAR_M = 15;
const PANELS_ROOM_M = 2.5;
const PITS_ROOM_M = 2.5;

type Kind = WiringFootShown['kind'];
/** What each card looks at; a card that is not here leaves the house as it is framed for the step. */
const LOOKS: {
  readonly [K in Kind]?: 'near' | 'move' | 'cable' | 'string' | 'free' | 'pits' | 'roof';
} = {
  ...{ box: 'near', boxes: 'near', remove: 'near', move: 'move', cable: 'cable' },
  ...{ battery: 'near', batteries: 'near', hybrid: 'near', board: 'near' },
  ...{ string: 'string', free: 'free', place: 'roof', earth: 'pits' },
};

/** The card has something of its own to look at. */
export const looksAtOne = ({ kind }: WiringFootShown): boolean => LOOKS[kind] !== undefined;

/** The card is about inverters, seen close from before their wall. */
export const looksNear = ({ kind }: WiringFootShown): boolean => LOOKS[kind] === 'near';

/** The inverter a card is about, or of all of them the one that was touched; `null` for none in particular. */
export const boxOf = (foot: WiringFootShown): string | null => {
  if (foot.kind === 'remove') return foot.remove.box;
  if (foot.kind === 'boxes') return foot.near;
  if (foot.kind === 'board') return foot.board.near;
  return foot.kind === 'box' ? foot.box.box : null;
};

/** The least and the most of some numbers, however many: a big site has more panels than a call takes. */
const spanOf = (all: readonly number[]): readonly [number, number] =>
  all.reduce<readonly [number, number]>(
    ([least, most], one) => [Math.min(least, one), Math.max(most, one)],
    [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY],
  );

const boxRound = (at: readonly Pick<ModelPoint, 'east' | 'north'>[], room: number): GroundBox => {
  const [west, east] = spanOf(at.map((one) => one.east));
  const [south, north] = spanOf(at.map((one) => one.north));
  return { west: west - room, east: east + room, south: south - room, north: north + room };
};

/** From before a face that looks `faceDeg`, a little to its side; `side` -1 is its other side. */
const before = (faceDeg: number, look: keyof typeof LOOK, side: 1 | -1 = 1): Facing => ({
  turn: Math.PI - (faceDeg - side * LOOK[look].asideDeg) * RADIANS,
  tilt: LOOK[look].tiltDeg * RADIANS,
});

/** The roofs seen from above, from the side the person looks from. */
const OVER_ROOFS: Facing = { turn: null, tilt: LOOK.roof.tiltDeg * RADIANS };

/** The inverters of a card, close, from before the one it is about, else the first. */
function nearFrame({ wiringDrawn: { boxes } }: StudioScreen, foot: WiringFootShown): Frame | null {
  const board = foot.kind === 'board' ? new Set(foot.board.boxes.map(({ box }) => box)) : null;
  const mine = board === null ? boxes : boxes.filter(({ id }) => board.has(id));
  const one = foot.kind === 'battery' ? foot.battery.box : boxOf(foot);
  const first = one === null ? mine[0] : mine.find(({ id }) => id === one);
  if (first === undefined) return null;
  const shown = one === null || foot.kind === 'boxes' || board !== null ? mine : [first];
  const { middle, faceDeg } = first.pose;
  const together = shown
    .map(({ pose }) => pose.middle)
    .filter((at) => Math.hypot(at.east - middle.east, at.north - middle.north) < TOGETHER_M);
  return {
    ...{ box: boxRound(together, WALL_ROOM_M), upM: middle.up + WALL_OVER_M },
    dropM: WALL_OVER_M + WALL_UNDER_M,
    facing: before(faceDeg, 'near'),
    ...{ whole: false, named: false },
  };
}

/** The bearing the thing in hand looks to, or the first inverter; `null` with none. */
function faceOf({ wiringDrawn: { boxes, things } }: StudioScreen): number | null {
  const at = [...boxes, ...things].find(({ picked }) => picked) ?? boxes[0] ?? things[0];
  return at === undefined || at.pose.inside ? null : at.pose.faceDeg;
}

/** How wide the roofs stand on the screen, looked at with this turn. */
function acrossOf(studio: StudioScreen, turn: number): number {
  const corners = studio.shown?.roofs.flatMap((roof) => roof.corners) ?? [];
  const across = corners.map(({ east, north }) => east * Math.cos(turn) + north * Math.sin(turn));
  return across.length === 0 ? 0 : Math.max(...across) - Math.min(...across);
}

/** How far the panels lean to a person who looks with this turn: 0 for flat ones, and for tents. */
function leanOf({ panelsDrawn }: StudioScreen, turn: number): number {
  let [lean, count] = [0, 0];
  for (const { model } of panelsDrawn.rows) {
    for (const { side } of model.panels) {
      const out = model.sides[side]?.normal;
      if (out === undefined) continue;
      // The person stands opposite to the way they look.
      lean += out.east * Math.sin(turn) - out.north * Math.cos(turn);
      count += 1;
    }
  }
  return count === 0 ? 0 : lean / count;
}

/**
 * From the corner beside the inverter, so its wall and the panels show in one look: of the wall's two
 * corners, the one the panels lean to, for from the other they are thin lines. Where they lean to none, the
 * one that lays the roofs' long side across a wide window, and up a phone's.
 */
function houseFacing(studio: StudioScreen): Facing | null {
  const face = faceOf(studio);
  if (face === null) return null;
  const [one, other] = [before(face, 'house', 1), before(face, 'house', -1)];
  const leans = leanOf(studio, one.turn ?? 0) - leanOf(studio, other.turn ?? 0);
  if (Math.abs(leans) > LEANS) {
    return leans > 0 ? one : other;
  }
  const wider = acrossOf(studio, one.turn ?? 0) - acrossOf(studio, other.turn ?? 0);
  const wide = window.innerWidth > window.innerHeight;
  return wider >= 0 === wide ? one : other;
}

/**
 * Every panel and every inverter, with the meter where it is near them: on a wide roof with few panels, not
 * the empty roof round them, and never the way to a gate far off.
 */
export function houseFrame(studio: StudioScreen): Frame {
  const points = wiringPointsOf(studio.wiringDrawn, studio.panelsDrawn.rows, 'all');
  const { west, east, south, north } = boxRound(points, METER_NEAR_M);
  // Read off the design: it is drawn only with the cables, after the house has been framed.
  const at = studio.document?.wiring?.meter?.at;
  const near =
    at !== undefined && at.east > west && at.east < east && at.north > south && at.north < north;
  const meters = near ? [{ ...at, up: 0 }] : [];
  return pointsFrame([...points, ...meters], HOUSE_ROOM_M, houseFacing(studio)) ?? noFrame;
}

/** The points a card is about, in the room over it. */
function pointsFrame(points: readonly ModelPoint[], room: number, facing: Facing | null) {
  if (points.length === 0) return null;
  const [downM, upM] = spanOf(points.map(({ up }) => up));
  return {
    box: boxRound(points, room),
    upM,
    dropM: upM - downM,
    facing,
    whole: true,
    named: false,
  };
}

/** The house round the thing in hand; on a big site not all of it, where the thing would be a dot. */
function moveFrame(studio: StudioScreen): Frame {
  const { boxes, things } = studio.wiringDrawn;
  const at = [...boxes, ...things].find(({ picked }) => picked)?.pose.middle;
  const house = houseFrame(studio);
  if (at === undefined || house.box === null) return noFrame;
  const near = boxRound([at], MOVE_ROOM_M);
  const least = boxRound([at], WALL_ROOM_M);
  // From over the house's top down to the thing itself: a meter at the gate stands lower than all else.
  const topM = Math.max(house.upM ?? at.up, at.up);
  const footM = Math.min(topM - (house.dropM ?? 0), at.up - WALL_UNDER_M);
  return {
    ...{ ...house, upM: topM, dropM: topM - footM },
    box: {
      west: Math.max(near.west, Math.min(house.box.west, least.west)),
      east: Math.min(near.east, Math.max(house.box.east, least.east)),
      south: Math.max(near.south, Math.min(house.box.south, least.south)),
      north: Math.min(near.north, Math.max(house.box.north, least.north)),
    },
  };
}

export function frameOf(
  studio: StudioScreen,
  foot: WiringFootShown,
  fromNear: boolean,
): Frame | null {
  const { wiringDrawn, panelsDrawn } = studio;
  const look = LOOKS[foot.kind];
  const face = faceOf(studio);
  const points = (what: 'string' | 'free' | 'cable') =>
    wiringPointsOf(wiringDrawn, panelsDrawn.rows, what);
  // Seen from before a wall nothing of a roof shows: the camera goes up over it first.
  const over = fromNear ? OVER_ROOFS : null;
  switch (look) {
    case 'near':
      return nearFrame(studio, foot);
    case 'move': {
      // A place in blue stands for one that is gone: that is what to look at.
      const [home] = wiringDrawn.homes;
      if (home !== undefined) {
        const { middle, faceDeg } = home.pose;
        return {
          ...{ ...noFrame, box: boxRound([middle], HOME_ROOM_M), upM: middle.up + WALL_OVER_M },
          ...{ dropM: HOME_ROOM_M, facing: before(faceDeg, 'move') },
        };
      }
      return { ...moveFrame(studio), facing: face === null ? null : before(face, 'move') };
    }
    case 'cable':
      return pointsFrame(points(look), PANELS_ROOM_M, face === null ? over : before(face, 'house'));
    case 'string':
    case 'free': {
      const found = pointsFrame(points(look), PANELS_ROOM_M, over);
      return found && { ...found, named: foot.kind === 'string' && foot.string.listed };
    }
    case 'pits':
      return pointsFrame(
        wiringDrawn.pits.map(({ at }) => ({ ...at, up: 0 })),
        PITS_ROOM_M,
        OVER_ROOFS,
      );
    case 'roof':
      return houseFrame(studio);
    default:
      return null;
  }
}

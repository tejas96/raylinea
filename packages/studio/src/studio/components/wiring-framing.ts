import { type StudioScreen, type WiringFootShown, wiringPointsOf } from '@raylinea/data/react';
import type { GroundPoint, ModelPoint } from '@raylinea/domain';
import type { Facing, GroundBox } from './camera-poses';
import { before, faceOf, houseFacing, overRoofs } from './wiring-facing';

/** What the Wiring step asks the camera to look at. */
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
  /** Just these lie in the room, where the box round them is wider than they are: a house that stands askew. */
  readonly round?: readonly ModelPoint[];
  /** Asked for by its name in a list: the camera goes to it, also from a view of the person's own. */
  readonly named: boolean;
}
export type Frame = Omit<WiringFrame, 'ask'>;
export const noFrame: Frame = {
  ...{ box: null, upM: null, dropM: null, facing: null, whole: false },
  named: false,
};

/** The wall shown each side of an inverter, over its middle for its tag, and under it for its cables. */
const WALL_ROOM_M = 1.3;
const WALL_OVER_M = 0.6;
const WALL_UNDER_M = 0.9;
/** The ground shown before a battery, so its foot stands clear of the card. */
const FLOOR_ROOM_M = 0.4;
/** Inverters farther than this from the first are not in one look with it. */
const TOGETHER_M = 8;
/** The wall shown round the place in blue: enough of the house to know where it is. */
const HOME_ROOM_M = 4;
/** The wall and the ground round a thing in hand: far enough to carry it to, near enough to take hold of. */
const MOVE_ROOM_M = 10;
/** The ground shown round all of it, and round a string's panels. */
const HOUSE_ROOM_M = 2;
/** A meter this near to the panels and the inverters is in one look with them. */
const METER_NEAR_M = 15;
const PANELS_ROOM_M = 2.5;
/** Half a panel round its middle, and a little. */
const PLACE_ROOM_M = 1.2;

type Kind = WiringFootShown['kind'];
/** What each card looks at; a card that is not here leaves the house as it is framed for the step. */
const LOOKS: {
  readonly [K in Kind]?: 'near' | 'move' | 'cable' | 'string' | 'free' | 'pits' | 'roof';
} = {
  ...{ box: 'near', boxes: 'near', remove: 'near', move: 'move', cable: 'cable' },
  ...{ battery: 'near', batteries: 'near', hybrid: 'near', board: 'near' },
  ...{ string: 'string', free: 'free', place: 'roof', earth: 'pits' },
};

/** What a card looks at: an offer off the grid is about its battery, and not about the house. */
const lookOf = (foot: WiringFootShown) =>
  foot.kind === 'offer' && foot.offer.alone !== null ? 'near' : LOOKS[foot.kind];

/** The card has something of its own to look at. */
export const looksAtOne = (foot: WiringFootShown): boolean => lookOf(foot) !== undefined;

/** The card is about inverters, seen close from before their wall. */
export const looksNear = (foot: WiringFootShown): boolean => lookOf(foot) === 'near';

/** The inverter a card is about, or of all of them the one that was touched; `null` for none in particular. */
export const boxOf = (foot: WiringFootShown): string | null => {
  if (foot.kind === 'remove') return foot.remove.box;
  if (foot.kind === 'boxes') return foot.near;
  if (foot.kind === 'board') return foot.board.near;
  return foot.kind === 'box' ? foot.box.box : null;
};

/** The cards that a battery is part of: what they ask about it must be in view. */
const BATTERY_CARDS: ReadonlySet<Kind> = new Set([
  ...(['battery', 'batteries', 'hybrid', 'remove', 'offer'] as const),
]);

/** The least and the most of some numbers, however many: a big site has more panels than a call takes. */
const spanOf = (all: readonly number[]): readonly [number, number] =>
  all.reduce<readonly [number, number]>(
    ([least, most], one) => [Math.min(least, one), Math.max(most, one)],
    [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY],
  );

export const boxRound = (
  at: readonly Pick<ModelPoint, 'east' | 'north'>[],
  room: number,
): GroundBox => {
  const [west, east] = spanOf(at.map((one) => one.east));
  const [south, north] = spanOf(at.map((one) => one.north));
  return { west: west - room, east: east + room, south: south - room, north: north + room };
};

/** Whether two things are in one look. */
const nearTo = (one: GroundPoint, other: GroundPoint): boolean =>
  Math.hypot(one.east - other.east, one.north - other.north) < TOGETHER_M;

/** The inverters of a card, close, from before the one it is about, else the first. */
function nearFrame(
  { wiringDrawn: { boxes, things } }: StudioScreen,
  foot: WiringFootShown,
): Frame | null {
  const board = foot.kind === 'board' ? new Set(foot.board.boxes.map(({ box }) => box)) : null;
  const mine = board === null ? boxes : boxes.filter(({ id }) => board.has(id));
  const one = foot.kind === 'battery' ? foot.battery.box : boxOf(foot);
  const stores = BATTERY_CARDS.has(foot.kind)
    ? things.flatMap((each) =>
        each.thing.of === 'battery' ? [{ ...each, joins: each.thing.joins }] : [],
      )
    : [];
  // One on the grid's side stays where an inverter goes, and one of the inverter's own port comes before it.
  const onGrid =
    foot.kind === 'remove' || stores.some(({ joins }) => joins === one)
      ? undefined
      : stores.find(({ joins }) => joins === 'ac');
  const box = one === null ? mine[0] : mine.find(({ id }) => id === one);
  // It may stand by the meter, far from every inverter: it is what the card is about.
  const first =
    onGrid !== undefined && (box === undefined || !nearTo(box.pose.middle, onGrid.pose.middle))
      ? onGrid
      : box;
  if (first === undefined) return null;
  const all = one === null || foot.kind === 'boxes' || board !== null;
  const shown = all ? mine : mine.filter(({ id }) => id === one);
  const { middle, faceDeg } = first.pose;
  // A card that is about a battery too shows it whole, where it stands near its inverter.
  const batteries = stores.flatMap(({ joins, pose, size }) =>
    (joins === 'ac' ? onGrid !== undefined : shown.some(({ id }) => id === joins))
      ? [{ ...pose.middle, up: pose.middle.up - size.highM / 2 - FLOOR_ROOM_M }]
      : [],
  );
  const together = [...shown.map(({ pose }) => pose.middle), ...batteries].filter((at) =>
    nearTo(at, middle),
  );
  const footM = Math.min(middle.up - WALL_UNDER_M, ...together.map(({ up }) => up));
  const topM = middle.up + WALL_OVER_M;
  return {
    ...{ box: boxRound(together, WALL_ROOM_M), upM: topM, dropM: topM - footM },
    facing: before(faceDeg, 'near'),
    ...{ whole: false, named: false },
  };
}

const allPoints = ({ wiringDrawn, panelsDrawn }: StudioScreen) =>
  wiringPointsOf(wiringDrawn, panelsDrawn.rows, 'all');

/**
 * Every panel and every inverter, with the meter where it is near them: on a wide roof with few panels, not
 * the empty roof round them, and never the way to a gate far off.
 */
export function houseFrame(studio: StudioScreen): Frame {
  // With no panels an inverter alone would be one wall: the whole house says more.
  if (studio.panelsDrawn.rows.length === 0) return noFrame;
  const { boxes, things } = studio.wiringDrawn;
  const points = allPoints(studio);
  const { west, east, south, north } = boxRound(points, METER_NEAR_M);
  // The lines of small inverters end at it, and an offer's is not saved yet. Else it is read off the design:
  // it is drawn only with the cables, after the house has been framed.
  const drawn = boxes.length > 0 ? undefined : things.find(({ thing }) => thing.of === 'meter');
  const at = drawn?.pose.middle ?? studio.document?.wiring?.meter?.at;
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

const aroundOf = ({ east, north, up }: ModelPoint): readonly ModelPoint[] =>
  [-PLACE_ROOM_M, PLACE_ROOM_M].flatMap((x) =>
    [-PLACE_ROOM_M, PLACE_ROOM_M].map((y) => ({ east: east + x, north: north + y, up })),
  );

/** The place of a sign's line: a case from before its wall, anything else from where the person looks. */
export function placeFrame(points: readonly ModelPoint[], faceDeg: number | null): Frame | null {
  if (faceDeg === null || points.length === 0) {
    const found = pointsFrame(points, PANELS_ROOM_M, null);
    return found && { ...found, round: points.flatMap(aroundOf) };
  }
  const [lowM, highM] = spanOf(points.map(({ up }) => up));
  const upM = highM + WALL_OVER_M;
  return {
    ...{ box: boxRound(points, WALL_ROOM_M), upM, dropM: upM - lowM + WALL_UNDER_M },
    ...{ facing: before(faceDeg, 'near'), whole: false, named: false },
  };
}

export function frameOf(
  studio: StudioScreen,
  foot: WiringFootShown,
  fromNear: boolean,
): Frame | null {
  const { wiringDrawn, panelsDrawn } = studio;
  const look = lookOf(foot);
  const face = faceOf(studio);
  const points = (what: 'string' | 'free' | 'cable') =>
    wiringPointsOf(wiringDrawn, panelsDrawn.rows, what);
  // Seen from before a wall nothing of a roof shows: the camera goes up over it first.
  const over = fromNear ? overRoofs : null;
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
      // The wires run from every frame down to the pits: all of it, or the pits alone say nothing.
      return pointsFrame(
        [...allPoints(studio), ...wiringDrawn.pits.map(({ at }) => ({ ...at, up: 0 }))],
        HOUSE_ROOM_M,
        overRoofs,
      );
    case 'roof':
      return houseFrame(studio);
    default:
      return null;
  }
}

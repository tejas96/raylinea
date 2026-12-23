import type { PanelMarketFacts } from '../format/panel-facts';
import type { StudioDocument } from './document';
import {
  alongOf,
  backOf,
  type FillFrame,
  fillFrame,
  fillGroundOf,
  groundAt,
} from './panel-fill-ground';
import { LINE_STEP_M } from './panel-fill-tables';
import type { KnownHold } from './panel-layout';
import type { PanelRoom } from './panel-room';
import type { RoomBlock, RoomInput } from './panel-room-blocks';
import { edgeShutOn, openEdgeOn } from './panel-way-edges';

/**
 * The ways across a room's rows: strips no panel stands on, so a person gets from the way
 * beside one row to the next.
 */

const RADIANS = Math.PI / 180;

/** The least way a design's layouts keep between rows, to a tank and across: a person's, else the market's. */
export const wayOf = (
  { panels }: Pick<StudioDocument, 'panels'>,
  { wayM }: Pick<PanelMarketFacts, 'wayM'>,
): number => panels?.safety.wayM?.metres ?? wayM;

/** How a room's ways across stand. */
interface Crossing {
  /** One at least this often along the rows, and up a slope; `null` on a flat roof. */
  readonly alongM: number;
  readonly upM: number | null;
  /** At least so many along the rows. */
  readonly least: number;
  /** One crosses the way beside every row, in each arm of the roof: nothing else joins those ways. */
  readonly joins: boolean;
}

/** The stretches of ground are read on lines this far apart; one with no room beside a way needs none. */
const LINES_M = 0.5;
const BESIDE_M = 2;

/** More ways across beside those at `us`, the fewest found, so that one crosses each stretch of ground. */
function waysJoining(room: PanelRoom, frame: FillFrame, us: readonly number[], half: number) {
  const ground = fillGroundOf(frame, room.usable, []);
  const lines = Math.floor((ground.toV - ground.fromV) / LINES_M);
  const crossed = (u: number) => (run: readonly [number, number]) =>
    u - half >= run[0] - 1e-6 && u + half <= run[1] + 1e-6;
  let left = Array.from({ length: lines }, (_, i) => ground.fromV + (i + 0.5) * LINES_M)
    .flatMap((v) => ground.freeIn(v, v + LINE_STEP_M, 2 * half + BESIDE_M))
    .filter((run) => !us.some((u) => crossed(u)(run)));
  const middle = (ground.fromU + ground.toU) / 2;
  const more: number[] = [];
  while (left.length > 0) {
    // The way that crosses the most, the nearest to the middle of those: there, or at a stretch's end.
    const places = left.flatMap(([from, to]) => {
      const [first, last] = [from + half, to - half];
      return [first, Math.min(Math.max(middle, first), last), last];
    });
    const tried = places.map((u) => ({ u, joined: left.filter(crossed(u)).length }));
    const best = tried.reduce((a, b) =>
      b.joined > a.joined ||
      (b.joined === a.joined && Math.abs(b.u - middle) < Math.abs(a.u - middle) - 1e-9)
        ? b
        : a,
    );
    more.push(best.u);
    left = left.filter((run) => !crossed(best.u)(run));
  }
  return more;
}

/**
 * The ways across a room, each a strip `wayM` wide square to its rows: one at least every so often
 * along them, and on a slope every so often up it.
 */
function crossWaysOf(
  room: PanelRoom,
  frame: FillFrame,
  wayM: number,
  every: Crossing,
): readonly RoomBlock[] {
  const points = room.usable.flat();
  if (points.length === 0) return [];
  const along = points.map((at) => alongOf(frame, at));
  const vs = points.map((at) => backOf(frame, at));
  const [u0, u1] = [Math.min(...along), Math.max(...along)];
  const [v0, v1] = [Math.min(...vs), Math.max(...vs)];
  const ring = (a: number, b: number, c: number, d: number) => [
    groundAt(frame, a, c),
    groundAt(frame, b, c),
    groundAt(frame, b, d),
    groundAt(frame, a, d),
  ];
  const parts = (length: number, step: number) => Math.max(Math.ceil(length / step - 1e-6), 1);
  const half = wayM / 2;
  const across = Math.max(parts(u1 - u0, every.alongM) - 1, every.joins ? 0 : every.least);
  const evenly = Array.from(
    { length: across },
    (_, i) => u0 + ((u1 - u0) * (i + 1)) / (across + 1),
  );
  const us = every.joins ? [...evenly, ...waysJoining(room, frame, evenly, half)] : evenly;
  const ways = us.map(
    (u, i): RoomBlock => ({
      ...{ why: 'cross_way', ring: ring(u - half, u + half, v0, v1), id: `across-${i}` },
    }),
  );
  if (every.upM === null) return ways;
  const slope = Math.cos(room.ground.slopeDeg * RADIANS);
  const up = parts((v1 - v0) / slope, every.upM) - 1;
  const level = Array.from({ length: up }, (_, i): RoomBlock => {
    const v = v0 + ((v1 - v0) * (i + 1)) / (up + 1);
    return {
      why: 'cross_way',
      ring: ring(u0, u1, v - half * slope, v + half * slope),
      id: `up-${i}`,
    };
  });
  return [...ways, ...level];
}

/** The ways across a room's rows; a frame people walk under needs none. */
export function acrossOf(
  input: RoomInput,
  room: PanelRoom,
  hold: KnownHold,
  turnDeg: number,
): readonly RoomBlock[] {
  if (hold === 'walk_under') return [];
  const { along, up } = input.panel.crossWayM;
  const level = room.side === null;
  const open = level && openEdgeOn(input, room.roof);
  return crossWaysOf(room, fillFrame(turnDeg), wayOf(input.document, input.panel), {
    ...{ alongM: along, upM: level ? null : up, least: open ? 1 : 0 },
    joins: level && hold === 'flat_on' && edgeShutOn(input, room.roof),
  });
}

import {
  type CableName,
  type CablePoint,
  type CableWay,
  cableNamed,
  type ModelPoint,
} from '@raylinea/domain';
import type { Touched } from '@raylinea/domain/studio-kernel';
import type { WiringWorks } from './use-wiring-works';

/** A white dot of the cable in hand: a finger pulls the cable there. */
export interface CableDot {
  readonly at: ModelPoint;
  /** Its place among the points a person bent it to. */
  readonly nth: number;
  /** It is no point yet: a pull makes one. */
  readonly fresh: boolean;
}

/** A straight piece shorter than this has no dot: two would lie on each other under a finger. */
const LONG_M = 1.1;
const DOTS_MOST = 6;

const far = (a: ModelPoint, b: ModelPoint): number =>
  Math.hypot(a.east - b.east, a.north - b.north, a.up - b.up);

interface Along {
  readonly at: ModelPoint;
  readonly m: number;
  readonly long: number;
}

/** The middle of each straight piece of a way, how far along it lies, and how long the piece is. */
function middlesOf({ from, pieces }: CableWay): readonly Along[] {
  const out: Along[] = [];
  let at = from;
  let m = 0;
  for (const { to } of pieces) {
    const long = far(at, to);
    const mid = {
      east: (at.east + to.east) / 2,
      north: (at.north + to.north) / 2,
      up: (at.up + to.up) / 2,
    };
    out.push({ at: mid, m: m + long / 2, long });
    at = to;
    m += long;
  }
  return out;
}

/** How far along a way the point of it lies that is nearest to a place on the plan. */
function alongOf(way: CableWay, { at }: CablePoint): Along {
  let best: Along = { at: way.from, m: 0, long: Number.POSITIVE_INFINITY };
  let m = 0;
  let before = way.from;
  for (const { to } of way.pieces) {
    const off = Math.hypot(to.east - at.east, to.north - at.north);
    m += far(before, to);
    before = to;
    if (off < best.long) best = { at: to, m, long: off };
  }
  return best;
}

/** The way of a cable a person may bend: a string's plus end, or a cable of the grid's side. */
export function wayInHand({ cables, wiring }: WiringWorks, cable: CableName): CableWay | null {
  const named = cableNamed(cable);
  if (named === null || cables === null) return null;
  if (named.of === 'string') {
    return cables.strings.find(({ string }) => string === named.string)?.ends[0] ?? null;
  }
  const goes = named.of === 'box' ? 'to_board' : named.of === 'board' ? 'to_main' : 'to_meter';
  const box = 'box' in named ? named.box : wiring.boxes[0]?.id;
  return (
    cables.grid.find((each) => each.goes === goes && box !== undefined && each.boxes.includes(box))
      ?.way ?? null
  );
}

/** The dots of the cable in hand: each point it was bent to, and the middle of each long piece. */
export function cableDotsOf(works: WiringWorks, cable: CableName): readonly CableDot[] {
  const way = wayInHand(works, cable);
  if (way === null) return [];
  const points = works.wiring.bends?.find((bend) => bend.cable === cable)?.points ?? [];
  const held = points.map((point, nth) => ({ ...alongOf(way, point), nth }));
  const free = middlesOf(way)
    .filter(({ long, at }) => long > LONG_M && held.every((each) => far(each.at, at) > LONG_M / 2))
    .sort((a, b) => b.long - a.long)
    .slice(0, Math.max(0, DOTS_MOST - held.length));
  return [
    ...held.map(({ at, nth }) => ({ at, nth, fresh: false })),
    ...free.map(({ at, m }) => ({
      at,
      nth: held.filter((each) => each.m < m).length,
      fresh: true,
    })),
  ];
}

/** Where a finger pulled a dot to, as a point the design keeps. */
export const pointOf = ({ roof, wall, at, upM }: Touched, roofId: string | null): CablePoint =>
  wall || roof === null ? { roof: null, at, upM: Math.max(0, upM) } : { roof: roofId, at, upM: 0 };

/** The points of a cable with one dot pulled to a place. */
export function pointsWith(
  points: readonly CablePoint[],
  { nth, fresh }: CableDot,
  to: CablePoint,
): readonly CablePoint[] {
  return [...points.slice(0, nth), to, ...points.slice(fresh ? nth : nth + 1)];
}

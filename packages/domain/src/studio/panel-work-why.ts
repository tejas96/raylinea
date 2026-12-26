import type { EmptyPlace } from './empty-why';
import type { GroundPoint } from './ground';
import { objectsOf } from './objects-edit';
import { acrossOf, wayOf } from './panel-cross-ways';
import { holdOn } from './panel-holds';
import { leastHighOf } from './panel-lay';
import { lowsOn, turnOn } from './panel-offers-ask';
import { type OfferWork, sunMapOf } from './panel-offers-work';
import { farFromRing, insideRings } from './panel-quads';
import type { PanelRoom } from './panel-room';
import { thingRing } from './panel-room-blocks';
import { holdsPanel, sidePoint, underLimit } from './panel-sides';
import { roundRows } from './panel-stays';
import { leastShareOf } from './panel-sun';
import { type SunSide, sunSidesOn } from './panel-sun-side';
import { betweenRows } from './panel-work-between';
import { besideEdge } from './panel-work-edge';
import { freeGroundAt, holds } from './panel-work-ground';
import { litRound } from './panel-work-lit';
import { rowThere } from './panel-work-one';
import { type EmptyAsk, type Found, found, type Read, usableShapes } from './panel-work-read';
import { roomUnder } from './panel-work-room';
import { shapeOf, shared, without } from './roof-polygons';
import { objectKeepClearOf } from './site-objects';
import { stoodNamed } from './wiring-things';

/**
 * Why is this empty? One place of a roof, read against what keeps panels
 * off it, the nearest reason first: the roof itself, what stands there, its edge, a way, the shade.
 */

const PERCENT = 100;

/** A side that is off: by a person, or because it gets too little of the sun the best one gets. */
function sideOff({ work, asked, rooms, room, roof }: Read): Found | null {
  if (room.side === null) return null;
  const shareOf = (each: PanelRoom) => work.planeShare(each.ground.slopeDeg, each.ground.downDeg);
  const best = Math.max(
    0,
    ...rooms.rooms.filter((each) => holdsPanel(each, asked.kind)).map(shareOf),
  );
  const { sidesOff } = asked.ask;
  const isOff = (each: PanelRoom) =>
    sidesOff === undefined
      ? underLimit(shareOf(each), best, work.input.panel.sideLimitPercent)
      : sidesOff.some((at) => insideRings(at, [...each.usable]));
  if (!isOff(room)) return null;
  const others = rooms.rooms.filter((each) => each !== room && isOff(each)).map(sidePoint);
  const face = work.input.scene.faces.filter((each) => each.roof === room.roof)[room.side];
  // Never rounded up to the limit it is under.
  const percent = Math.floor((shareOf(room) / (best || 1)) * PERCENT);
  return found({ kind: 'side_off', percent, others }, [
    { outer: face?.corners ?? roof.corners, holes: face?.holes ?? [] },
  ]);
}

/** An inverter or a battery stands there. */
function boxStands(name: string, ground: Found['ground']): Found | null {
  const stood = stoodNamed(name);
  return stood === null ? null : found({ kind: stood.of, stood }, ground);
}

/** A thing is in the way there, or the place it keeps free round itself. */
function thingStands({ work, asked }: Read, block: Read['room']['blocks'][number]): Found {
  const { document, panel } = work.input;
  const thing = block.id ?? '';
  const object = objectsOf(document).find((each) => each.id === thing);
  const { overM } = block;
  const gapM = object === undefined ? 0 : objectKeepClearOf(object);
  const own = object === undefined ? block.ring : thingRing(object, 0);
  return found(
    {
      ...{ kind: 'thing', thing, gapM },
      where: gapM === 0 || insideRings(asked.at, [own]) ? 'on' : 'gap',
      overM: overM !== undefined && overM <= panel.walkUnderMaxM + 1e-9 ? overM : null,
    },
    [shapeOf(block.ring)],
  );
}

/** What stands there, or is kept free there: the smallest piece of ground where two lie over each other. */
function standsThere(read: Read): Found | null {
  const { work, asked, room } = read;
  const over = room.blocks
    .filter((block) => insideRings(asked.at, [block.ring]))
    .sort((a, b) => farFromRing(asked.at, a.ring) - farFromRing(asked.at, b.ring));
  const [block] = over;
  if (block === undefined) return null;
  const id = block.id ?? '';
  const ground = [shapeOf(block.ring)];
  switch (block.why) {
    case 'thing':
      return thingStands(read, block);
    case 'opening':
      return found({ kind: 'opening', thing: id }, ground);
    case 'wall':
    case 'rim': {
      const { document, facts, panel } = work.input;
      const roof = document.roofs.find((each) => each.id === id);
      const frame = without(ground, roof === undefined ? [] : [shapeOf(roof.corners)]) ?? ground;
      if (block.why === 'wall') {
        return found({ kind: 'wall', roof: id, gapM: panel.wallGapM }, frame);
      }
      const own = document.roofs[room.roof]?.setback?.metres ?? facts.setbackM;
      return found({ kind: 'edge', gapM: own, fixed: false }, frame);
    }
    case 'shed':
      return found({ kind: 'shed', roof: id }, ground);
    case 'free':
      return found({ kind: 'free', area: id }, ground);
    case 'box':
      return boxStands(id, ground);
    case 'rod':
      return found({ kind: 'rod', rod: id }, ground);
    case 'cross_way':
      return found({ kind: 'walk' }, ground);
    default:
      return found({ kind: block.why }, ground);
  }
}

/** A way across the rows. */
function onWayAcross({ work, asked, room, hold }: Read): Found | null {
  const turnDeg = turnOn(work.input, room, asked.ask.lie, hold === 'flat_on');
  const way = acrossOf(work.input, room, hold, turnDeg).find(({ ring }) =>
    insideRings(asked.at, [ring]),
  );
  if (way === undefined) return null;
  const { outer, holes } = { outer: way.ring, holes: [] };
  return found(
    { kind: 'walk' },
    shared([{ outer, holes }], usableShapes(room)) ?? [shapeOf(outer)],
  );
}

/** The sun side of each thing that needs the sun, where even the lowest row would shade it at midwinter. */
function sunSidesKept({ work, asked, rooms, room, hold }: Read): readonly SunSide[] {
  const { ask, kind } = asked;
  const { input } = work;
  const flatOn = hold === 'flat_on';
  const highM = leastHighOf({
    ...{
      room,
      kind,
      hold,
      flatOn,
      lie: ask.lie,
      facts: input.panel,
      wayM: wayOf(input.document, input.panel),
    },
    ...{ lows: lowsOn(input, rooms, ask, hold), edgeShut: false },
    ...(ask.way === undefined ? {} : { way: ask.way }),
  });
  return highM === null ? [] : sunSidesOn(work, room, ask.lie, flatOn)(highM);
}

/** The place lies on such a side: its thing, and the gap a row keeps from it there. */
function onSunSide({ room }: Read, side: SunSide): Found {
  const ground = [shapeOf(side.ring)];
  return found(
    { kind: 'thing', thing: side.id ?? '', where: 'sun_side', gapM: side.gapM, overM: null },
    shared(ground, usableShapes(room)) ?? ground,
  );
}

function beforeSun(read: Read): Found | null {
  const side = sunSidesKept(read).find(({ ring }) => insideRings(read.asked.at, [ring]));
  return side === undefined ? null : onSunSide(read, side);
}

/** Less of its sun than the market takes. */
function inShade(read: Read): Found | null {
  const { work, asked, rooms, room, hold, rows } = read;
  if (asked.ask.shady === true) return null;
  const limit = leastShareOf(work.input.panel.shadeLimitPercent);
  const lows = lowsOn(work.input, rooms, asked.ask, hold);
  const sun = sunMapOf(work, room, Math.min(...lows));
  const share = sun.at(asked.at);
  if (share >= limit) return null;
  const { gapM } = work.input.panel;
  const taken = [...room.blocks, ...roundRows(rows, asked.kinds, room.ground, 0, gapM)];
  const free = freeGroundAt(
    asked.at,
    room.usable,
    taken.map(({ ring }) => ring),
  );
  const shady = litOn(read, (at) => sun.at(at) < limit && free.some((shape) => holds(shape, at)));
  return found({ kind: 'shade', percent: Math.round(share * PERCENT), row: null }, shady);
}

/** The ground round the place where `isLit`, as one clean shape square to the house. */
const litOn = ({ work, asked, room, hold }: Read, isLit: (at: GroundPoint) => boolean) =>
  litRound(asked.at, turnOn(work.input, room, 'house', hold === 'flat_on'), isLit);

/** Nothing is in the way yet: the free ground there, and how many panels fit on it side by side. */
function stillOpen(read: Read): Found {
  const { asked, work, room, rows } = read;
  const { gapM } = work.input.panel;
  const ringsOf = (wayM: number) =>
    [...room.blocks, ...roundRows(rows, asked.kinds, room.ground, wayM, gapM)].map(
      ({ ring }) => ring,
    );
  const taken = ringsOf(wayOf(work.input.document, work.input.panel));
  const one = rowThere(read, taken);
  if (one.kind === 'sun_side') return onSunSide(read, one.side);
  const sunny = sunSidesKept(read).map(({ ring }) => ring);
  const free = freeGroundAt(asked.at, room.usable, [...taken, ...sunny]);
  // Beside a row nothing may take its own way round: that way is lit then.
  const tables = free.length > 0 ? [] : [...ringsOf(0), ...sunny];
  const isLit = (at: GroundPoint) =>
    free.length > 0
      ? free.some((shape) => holds(shape, at))
      : insideRings(at, room.usable) && !tables.some((ring) => insideRings(at, [ring]));
  const lit = litOn(read, isLit);
  switch (one.kind) {
    case 'row':
      return found({ kind: 'open', row: one.row }, lit);
    case 'shade':
      return found({ kind: 'shade', percent: Math.round(one.share * PERCENT), row: one.row }, lit);
    case 'small':
      return found({ kind: 'open', row: null }, lit);
    default:
      return found({ kind: one.kind }, lit);
  }
}

/** Why a place with no panel on it is empty; `null` off the roofs. */
export function emptyPlaceOf(work: OfferWork, asked: EmptyAsk): EmptyPlace | null {
  const rooms = work.roofs.find((each) => each.on === asked.on);
  const roof = rooms === undefined ? undefined : work.input.document.roofs[rooms.roof];
  if (rooms === undefined || roof === undefined) return null;
  const said = ({ reason, ground }: Found): EmptyPlace => ({
    ...{ on: asked.on, at: asked.at, reason },
    ground: ground.length > 0 ? ground : [shapeOf(roof.corners)],
  });
  if (rooms.none !== null)
    return said(found({ kind: 'none', why: rooms.none }, [shapeOf(roof.corners)]));
  const room = roomUnder(work, rooms.roof, asked.at);
  const hold =
    room === null
      ? null
      : holdOn(rooms.mounting, room.side !== null, rooms.material, asked.ask.hold);
  if (room === null || hold === null) return null;
  const rows = asked.rows.filter((row) => row.on === asked.on);
  const read: Read = { work, asked, rooms, room, roof, hold, rows };
  return said(
    sideOff(read) ??
      standsThere(read) ??
      besideEdge(read) ??
      onWayAcross(read) ??
      beforeSun(read) ??
      betweenRows(read) ??
      inShade(read) ??
      stillOpen(read),
  );
}

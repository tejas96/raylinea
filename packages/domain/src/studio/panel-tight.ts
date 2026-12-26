import type { Roof } from './document';
import type { GroundPoint } from './ground';
import type { RoofTight } from './panel-layout';
import type { PanelRoom } from './panel-room';
import type { BlockReason } from './panel-room-blocks';
import type { PanelSize, RowGround } from './panel-rows';
import type { RoofFacts } from './roof-levels';
import { roofSidesOf as groundSidesOf } from './roof-zones';

/**
 * Why no row of panels fits on a roof that could hold them: its shade, the things on it, the areas a person
 * keeps free, its edge gap, or that it is too small or too narrow for one, whatever stands on it. Each is
 * asked of the roof laid without it, so what is said is what helps; and said with its numbers.
 */

/** A place's two sides, as the smallest box round it gives them. */
type Box = ReturnType<typeof groundSidesOf>;

const NO_BOX: Box = { shortM: 0, longM: 0 };
const RADIANS = Math.PI / 180;

/** The place as long as it is along the roof: from above a slope looks shorter than a panel on it. */
function alongRoof({ slopeDeg, downDeg }: RowGround) {
  const down = { east: Math.sin(downDeg * RADIANS), north: Math.cos(downDeg * RADIANS) };
  const longer = 1 / Math.cos(slopeDeg * RADIANS) - 1;
  return ({ east, north }: GroundPoint): readonly [number, number] => {
    const by = (east * down.east + north * down.north) * longer;
    return [east + down.east * by, north + down.north * by];
  };
}

const boxesOf = (rooms: readonly PanelRoom[]): readonly Box[] =>
  rooms.flatMap(({ usable, ground }) =>
    usable.map((ring: readonly GroundPoint[]) => groundSidesOf(ring.map(alongRoof(ground)))),
  );

/** What the Objects step can change: the things, and the clear path in front of a stair room. */
const OF_THINGS: readonly BlockReason[] = ['thing', 'opening', 'stairs'];
const KEPT_FREE: readonly BlockReason[] = ['free'];

const without = (rooms: readonly PanelRoom[], gone: readonly BlockReason[]): readonly PanelRoom[] =>
  rooms.map((room) => ({
    ...room,
    blocks: room.blocks.filter(({ why }) => !gone.includes(why)),
  }));

function whyTight({ rooms, noGap, holds }: TightAsk): RoofTight['why'] {
  if (holds(rooms)) return 'shade';
  if (holds(without(rooms, OF_THINGS))) return 'things';
  if (holds(without(rooms, KEPT_FREE))) return 'free';
  if (holds(noGap)) return 'edge';
  // No one of them alone: the first of those that help together.
  const both = [...OF_THINGS, ...KEPT_FREE];
  if (holds(without(rooms, both))) return 'things';
  return holds(without(noGap, both)) ? 'edge' : 'small';
}

export interface TightAsk {
  /** Its rooms as they are, and as they would be with its own edge gap at 0 (`roomsNoGap`). */
  readonly rooms: readonly PanelRoom[];
  readonly noGap: readonly PanelRoom[];
  /** Whether a row fits in rooms like these, their shady places used too. */
  readonly holds: (rooms: readonly PanelRoom[]) => boolean;
}

export function tightOf(roof: Roof, facts: RoofFacts, ask: TightAsk, size: PanelSize): RoofTight {
  const widest = boxesOf(ask.rooms).reduce(
    (most, box) => (box.shortM > most.shortM ? box : most),
    NO_BOX,
  );
  return {
    why: whyTight(ask),
    gapM: roof.setback?.metres ?? facts.setbackM,
    ...{ leftM: widest.shortM, leftLongM: widest.longM },
    ...{ needM: Math.min(size.alongM, size.upM), longM: Math.max(size.alongM, size.upM) },
  };
}

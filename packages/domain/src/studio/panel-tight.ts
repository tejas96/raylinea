import type { Roof } from './document';
import type { GroundPoint } from './ground';
import type { RoofTight } from './panel-layout';
import type { PanelRoom } from './panel-room';
import type { PanelSize } from './panel-rows';
import type { RoofFacts } from './roof-levels';

/**
 * Why not one panel fits on a roof that could hold them: the strip its edge gap leaves
 * is narrower than a panel, or what stands on it takes the room. Said with its numbers, so a person
 * knows what to change.
 */

/** A side shorter than this says nothing of a ring's width. */
const SHORT_M = 0.01;

/** The narrowest way across a ring, read square to each of its sides. */
function acrossOf(ring: readonly GroundPoint[]): number {
  const widths = ring.map((from, i) => {
    const to = ring[(i + 1) % ring.length] as GroundPoint;
    const [e, n] = [to.east - from.east, to.north - from.north];
    const length = Math.hypot(e, n);
    if (length < SHORT_M) return Number.MAX_VALUE;
    const off = (at: GroundPoint) =>
      ((at.east - from.east) * n - (at.north - from.north) * e) / length;
    return Math.max(...ring.map((at) => Math.abs(off(at))));
  });
  return widths.length === 0 ? 0 : Math.min(...widths);
}

export function tightOf(
  roof: Roof,
  facts: RoofFacts,
  rooms: readonly PanelRoom[],
  size: PanelSize,
): RoofTight {
  const leftM = Math.max(0, ...rooms.flatMap((room) => room.usable.map(acrossOf)));
  const needM = Math.min(size.alongM, size.upM);
  return {
    why: leftM < needM ? 'edge' : 'things',
    gapM: roof.setback?.metres ?? facts.setbackM,
    leftM,
    needM,
  };
}

import type { GroundPoint } from './ground';
import type { RoofOfferSide } from './panel-layout';
import { farFromRing, insideRings, quadMiddle } from './panel-quads';
import type { PanelRoom } from './panel-room';
import { panelSizeOf } from './panel-rows';
import type { PanelKind } from './panels';

/**
 * The sides of a sloped roof as its card shows them: each with what its own
 * direction and slope make of the best plane's year, and whether it starts on. Direction alone decides
 * that; shade has its own limit and is never mixed in.
 */

/** A point inside a side: how a design names one that a person turned off. */
export function sidePoint(room: PanelRoom): { readonly east: number; readonly north: number } {
  const widest = [...room.usable].sort((a, b) => b.length - a.length)[0] ?? [];
  return quadMiddle(widest);
}

/** Whether a side can hold one panel at all: one too narrow for any is no measure of the sun. */
export function holdsPanel(room: PanelRoom, kind: PanelKind): boolean {
  const size = panelSizeOf(kind.spec, 'upright');
  const least = size === null ? 0 : Math.min(size.alongM, size.upM) / 2;
  return room.usable.some((ring) => {
    const middle = ring.reduce(
      (sum, at) => ({
        east: sum.east + at.east / ring.length,
        north: sum.north + at.north / ring.length,
      }),
      { east: 0, north: 0 },
    );
    return farFromRing(middle, ring) >= least;
  });
}

/** A side that makes less than the market's share of what the best one makes starts off. */
export const underLimit = (share: number, best: number, limitPercent: number): boolean =>
  share < (best * limitPercent) / 100 - 1e-9;

/** The sides a person turned off, as the maths asks of each; `null`: nobody chose, so the sun does. */
export function offBy(
  sidesOff: readonly GroundPoint[] | undefined,
): ((room: PanelRoom) => boolean) | null {
  if (sidesOff === undefined) return null;
  return (room) => sidesOff.some((at) => insideRings(at, room.usable));
}

/** A side of a roof with the panels that fit on it. */
export interface SideLaid {
  readonly room: PanelRoom;
  readonly fits: number;
}

/** Each side of one roof; `off`: the sides a person turned off, or `null` to start by the sun. */
export function sidesOf(
  laid: readonly SideLaid[],
  shareOf: (tiltDeg: number, facingDeg: number) => number,
  limitPercent: number,
  off: ((room: PanelRoom) => boolean) | null,
  kind: PanelKind,
): readonly RoofOfferSide[] {
  const shares = laid.map(({ room }) => shareOf(room.ground.slopeDeg, room.ground.downDeg));
  // Read by its ground, not by what is still free on it: a side full of rows that stay is the best still.
  const best = Math.max(
    0,
    ...shares.filter((_, i) => holdsPanel((laid[i] as SideLaid).room, kind)),
  );
  return laid.map(({ room, fits }, i): RoofOfferSide => {
    const share = shares[i] as number;
    return {
      side: room.side ?? 0,
      at: sidePoint(room),
      slopeDeg: room.ground.slopeDeg,
      facingDeg: room.ground.downDeg,
      share,
      fits,
      off: off === null ? underLimit(share, best, limitPercent) : off(room),
    };
  });
}

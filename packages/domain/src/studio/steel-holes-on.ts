import { MM_PER_M } from '../format/measurement';
import type { SteelSize } from './steel';
import { isClosed } from './steel-bolt-fit';
import { cross3, dot3, length3, minus3, times3, unit3, type V3 } from './steel-maker';
import type { SteelBarKind } from './steel-parts';

/**
 * A workshop hole as it stands on a piece (`steel-holes.ts`): where along the piece and
 * across its side, how wide, which side, and the list one piece's holes are laid in.
 */

/** `web`: the tall side; `flange`: the narrow side that meets the next bar; `top`: where a clamp stands; `face`: an angle's or a plate's flat. */
export type HoleSide = 'web' | 'flange' | 'top' | 'face';

export interface SteelHole {
  readonly atMm: number;
  /**
   * Across its side, from the side's middle line: on the web toward the way the section's height
   * stands, on any other side toward the piece's way crossed with it. 0 on the middle line.
   */
  readonly acrossMm: number;
  /** The hole's width. */
  readonly mm: number;
  readonly side: HoleSide;
  /** A slot: its width and its length along the piece. */
  readonly slot?: readonly [number, number];
  /** A drain hole: water out of the lip. */
  readonly drain?: true;
  /** Through both walls of a closed tube, straight across. */
  readonly through?: true;
  /** A welded tube's vent and drain hole before hot-dip zinc, through both walls. */
  readonly vent?: true;
}

/** A piece as the holes read it: its first end, its way, the way its section's height stands, its length, its section. */
export interface Piece {
  readonly kind: SteelBarKind;
  readonly a: V3;
  readonly w: V3;
  readonly up: V3;
  readonly long: number;
  readonly size: SteelSize | undefined;
}

/** Through both walls of a piece that is a closed tube. */
export const throughOf = (piece: Piece) =>
  piece.size !== undefined && isClosed(piece.size) ? { through: true as const } : {};

/** A point on a piece: metres along it, and the way across to it. */
export interface On {
  readonly s: number;
  /** The way from the piece's line to the point, square to the line. */
  readonly off: V3;
}

/** Where a point stands on a piece, when it is within `reach` of its line; `null` off it. */
export function along(piece: Piece, at: V3, reach: number): On | null {
  const v = minus3(at, piece.a);
  const s = dot3(v, piece.w);
  if (s < -0.001 || s > piece.long + 0.001) return null;
  const off = minus3(v, times3(piece.w, s));
  return length3(off) < reach ? { s, off } : null;
}

/** Across a side, in whole millimetres: the web spans the section's height, every other side its width. */
function acrossOf(piece: Piece, off: V3, side: HoleSide): number {
  const height = unit3(minus3(piece.up, times3(piece.w, dot3(piece.up, piece.w))));
  const way = side === 'web' ? height : unit3(cross3(piece.w, height));
  return Math.round(dot3(off, way) * MM_PER_M) || 0;
}

/** The holes laid on one piece, kept once each by place, side and place across it. */
export function holeList(piece: Piece) {
  const out = new Map<string, SteelHole>();
  const put = (on: On | number, hole: Omit<SteelHole, 'atMm' | 'acrossMm'>) => {
    const s = typeof on === 'number' ? on : on.s;
    const atMm = Math.round(s * MM_PER_M);
    if (atMm <= 0 || atMm >= Math.round(piece.long * MM_PER_M)) return;
    const acrossMm = typeof on === 'number' ? 0 : acrossOf(piece, on.off, hole.side);
    const key = `${atMm}|${hole.side}|${acrossMm}`;
    if (!out.has(key)) out.set(key, { atMm, acrossMm, ...hole });
  };
  return {
    put,
    holes: () => [...out.values()].sort((p, q) => p.atMm - q.atMm || p.acrossMm - q.acrossMm),
  };
}

export type Put = ReturnType<typeof holeList>['put'];

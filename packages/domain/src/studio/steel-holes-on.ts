import { MM_PER_M } from '../format/measurement';
import type { SteelSize } from './steel';
import { isClosed } from './steel-bolt-fit';
import { cross3, dot3, length3, minus3, times3, unit3, type V3 } from './steel-maker';
import type { HoleSide, SteelBarKind } from './steel-parts';

/**
 * A workshop hole as it stands on a piece (`steel-holes.ts`): where along the piece and
 * across its side, how wide, which side, and the list one piece's holes are laid in.
 */

export interface SteelHole {
  readonly atMm: number;
  /**
   * Across its side, from the side's middle line: on the web toward the way the section's height
   * stands, on any other side toward the back of the web. 0 on the middle line.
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
  /** The side of a tent it is on: a part of the other side is none of its own. */
  readonly tentSide: number;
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

/** The way a piece's section stands up, square to it. */
const heightOf = (piece: Piece): V3 =>
  unit3(minus3(piece.up, times3(piece.w, dot3(piece.up, piece.w))));

/** A narrow side: the one a way points out of. A bolt through a closed tube makes its hole in both, said once. */
const narrowSide = (piece: Piece, way: V3): HoleSide =>
  throughOf(piece).through === true || dot3(way, heightOf(piece)) >= 0 ? 'top' : 'under';

/** The side of a piece that a way points out of. */
export const sideOut = (piece: Piece, way: V3): HoleSide =>
  Math.abs(dot3(way, heightOf(piece))) >= Math.SQRT1_2 ? narrowSide(piece, way) : 'web';

/** Across a side, in whole millimetres: the web spans the section's height, every other side its width. */
function acrossOf(piece: Piece, off: V3, side: HoleSide): number {
  const height = heightOf(piece);
  const way = side === 'web' ? height : unit3(cross3(piece.w, height));
  return Math.round(dot3(off, way) * MM_PER_M) || 0;
}

/** Whether a hole stands whole on its side: one that does not is of a part that holds another piece. */
function isOnSide(
  { size }: Piece,
  acrossMm: number,
  hole: Pick<SteelHole, 'side' | 'mm' | 'slot'>,
) {
  if (size === undefined || hole.side === 'face') return true;
  const wide = hole.side === 'web' ? size.h : size.b;
  return Math.abs(acrossMm) + (hole.slot?.[0] ?? hole.mm) / 2 <= wide / 2;
}

/** The holes laid on one piece, kept once each by place, side and place across it. */
export function holeList(piece: Piece) {
  const out = new Map<string, SteelHole>();
  /** Whether the piece has the hole: one that does not stand whole on it is not made. */
  const put = (on: On | number, hole: Omit<SteelHole, 'atMm' | 'acrossMm'>): boolean => {
    const s = typeof on === 'number' ? on : on.s;
    const atMm = Math.round(s * MM_PER_M);
    if (atMm <= 0 || atMm >= Math.round(piece.long * MM_PER_M)) return false;
    const acrossMm = typeof on === 'number' ? 0 : acrossOf(piece, on.off, hole.side);
    if (!isOnSide(piece, acrossMm, hole)) return false;
    const key = `${atMm}|${hole.side}|${acrossMm}`;
    if (!out.has(key)) out.set(key, { atMm, acrossMm, ...hole });
    return true;
  };
  return {
    put,
    holes: () => [...out.values()].sort((p, q) => p.atMm - q.atMm || p.acrossMm - q.acrossMm),
  };
}

export type Put = ReturnType<typeof holeList>['put'];

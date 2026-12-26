import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { rowReplaced, rowSplit } from './panel-row-edit';
import type { RowLay } from './panel-rows';
import type { PanelRow } from './panels';
import { rowsMoved } from './panels-edit';
import { steelRelaid } from './steel-edit';
import { panelsBefore, rowAlong, rowAxisOf, rowPitchOf } from './steel-row-axis';
import type { WiringRules } from './wiring-lengths';

/**
 * A row split where the slab under it has a joint: the two halves of the house
 * move apart and back, so no bar may cross. The cut falls in the gap between two panels nearest the
 * joint, by the Panels step's own split, and the halves part so the joint lies in the gap between
 * them, the frame's split gap wide: the half the panel over the joint went to moves to its side, by
 * less than a panel. A row the joint split is never crossed by it again, so it is asked once. And the
 * sizes a bolt is offered in and how deep it goes in a slab.
 */

/** Where a row is cut in two: the panels before the cut, and the stretch along the row the gap holds. */
export interface RowCut {
  readonly first: number;
  /** Metres from the row's first panel edge: from here to `toM` stands in the gap, half a gap clear. */
  readonly fromM: number;
  readonly toM: number;
}

/** Which half of a split row makes the room for the gap: each its own part of it, or one of them alone. */
export type SplitBy = 'both' | 'first' | 'second';
/** In the order they are tried. */
export const SPLIT_BY: readonly SplitBy[] = ['both', 'first', 'second'];

/** A slab joint's cut, with where it crosses the row's middle line and the row's way along itself. */
export interface SlabJointCut extends RowCut {
  readonly at: GroundPoint;
  readonly along: GroundPoint;
}

/** A point in the row's own measure: along from its first panel edge, across from its middle line. */
type Local = { readonly s: number; readonly w: number };

/** The share of a segment from `a` to `b` that lies within `half` of the middle line; `null` with none. */
function withinOf(a: Local, b: Local, half: number): readonly [number, number] | null {
  const dw = b.w - a.w;
  if (dw === 0) return Math.abs(a.w) <= half ? [0, 1] : null;
  const [t1, t2] = [(-half - a.w) / dw, (half - a.w) / dw];
  const [lo, hi] = [Math.max(0, Math.min(t1, t2)), Math.min(1, Math.max(t1, t2))];
  return lo > hi ? null : [lo, hi];
}

/**
 * Where a slab joint crosses a row: the cut in the gap between two panels nearest it, and the stretch
 * along the row its segment covers across the row's whole depth — a slanting joint covers more — which
 * the gap must hold. `null` where the joint misses the row's middle line or the row has one column.
 */
export function slabJointCutOf(
  row: Pick<PanelRow, 'at' | 'across'>,
  lay: RowLay,
  joint: readonly GroundPoint[],
): SlabJointCut | null {
  if (row.across < 2) return null;
  const { step, flat, u, v, first } = rowAxisOf(row, lay);
  const local = joint.map((p): Local => {
    const [east, north] = [p.east - first.east, p.north - first.north];
    return { s: (east * u.east + north * u.north) / flat, w: east * v.east + north * v.north };
  });
  for (let i = 0; i + 1 < local.length; i++) {
    const [a, b] = [local[i] as Local, local[i + 1] as Local];
    // Along the middle line, or not reaching it: this segment does not cross the row.
    if (a.w === b.w || Math.sign(a.w) === Math.sign(b.w)) continue;
    const t = a.w / (a.w - b.w);
    const s = a.s + (b.s - a.s) * t;
    const within = withinOf(a, b, lay.deepM / 2);
    if (s < 0 || s > lay.wideM || within === null) continue;
    const [fromM, toM] = within.map((share) => a.s + (b.s - a.s) * share).sort((x, y) => x - y);
    const at = { east: first.east + step.east * s, north: first.north + step.north * s };
    return { first: panelsBefore(row, lay, s), fromM: fromM ?? s, toM: toM ?? s, at, along: u };
  }
  return null;
}

/**
 * *Split it*: the row as two at `cut.first` columns, by the Panels step's split — each half takes its
 * own steel — then each half moved only as far as the gap needs, so the stretch the cut names stands in
 * it with half of `apartM` clear each side, its steel in step with it. `by`: with one half giving way
 * alone, the gap is as wide and the other half stands nearer the stretch, at most at its edge. The same
 * design where the cut leaves no two halves (a row one panel wide, a half with no panel); `null` past the
 * rows a design holds.
 */
export function steelSplitAtJoint(
  document: StudioDocument,
  row: PanelRow,
  lay: RowLay,
  newId: string,
  cut: RowCut,
  apartM: number,
  rules: WiringRules,
  by: SplitBy = 'both',
): StudioDocument | null {
  const pieces = rowSplit(row, lay, newId, cut.first);
  if (pieces.length < 2) return document;
  const split = rowReplaced(document, row.id, pieces, lay, rules);
  if (split === null) return null;
  const { step } = rowAxisOf(row, lay);
  // The first half's last panel edge and the second half's first, as the row stood.
  const end = cut.first * rowPitchOf(lay) - lay.gapM;
  const start = cut.first * rowPitchOf(lay);
  const clear = apartM / 2;
  const [back, on] = [Math.min(0, cut.fromM - clear - end), Math.max(0, cut.toM + clear - start)];
  const over = { both: 0, first: -Math.min(on, clear), second: Math.min(-back, clear) }[by];
  const moved = pieces.map((piece, i) => rowAlong(piece, step, (i === 0 ? back : on) + over));
  // The step's own move: the halves' steel stays in step with them, so neither reads as changed away.
  return steelRelaid(
    rowsMoved(split, moved),
    moved.map((piece) => piece.id),
  );
}

/** How deep a slab bolt goes: its own length, at most this share of the slab. */
export const boltDepthMm = (anchorMm: number, slabMm: number, share: number): number =>
  Math.min(anchorMm, Math.round(slabMm * share));

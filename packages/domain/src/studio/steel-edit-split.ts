import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { rowMovedTo, rowReplaced, rowSplit } from './panel-row-edit';
import { panelSizeOf, type RowLay, rowLayOf } from './panel-rows';
import type { PanelRow } from './panels';
import { panelsOf, rowsMoved } from './panels-edit';
import type { SteelRow } from './steel';
import { steelRelaid } from './steel-edit';
import { handsCarried, type RowFrom } from './steel-follow-hand';
import { rowStretchOf, steelTablesOf } from './steel-tables';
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

/** A row's way along itself and across it, flat and one long; its first panel edge; and how long it is. */
function axisOf(row: Pick<PanelRow, 'at'>, lay: RowLay) {
  const along = lay.sides[0]?.along ?? { east: 1, north: 0 };
  const flat = Math.hypot(along.east, along.north) || 1;
  const u = { east: along.east / flat, north: along.north / flat };
  const v = { east: -u.north, north: u.east };
  const half = lay.wideM / 2;
  const first = { east: row.at.east - u.east * half, north: row.at.north - u.north * half };
  return { u, v, first, wide: lay.wideM };
}

const pitchOf = (lay: RowLay): number => lay.size.alongM + lay.gapM;

/** The panels before a cut in the gap between two panels nearest `atM`: never none, never all. */
const firstNear = (row: Pick<PanelRow, 'across'>, lay: RowLay, atM: number): number =>
  Math.min(row.across - 1, Math.max(1, Math.round((atM + lay.gapM / 2) / pitchOf(lay))));

/**
 * The cut in the gap between two panels nearest `atM`, metres along the row: the gap alone stands
 * clear, so the halves part evenly about it (a heat gap at a bar's join).
 */
function rowCutNear(row: Pick<PanelRow, 'across'>, lay: RowLay, atM: number): RowCut {
  const first = firstNear(row, lay, atM);
  const middle = first * pitchOf(lay) - lay.gapM / 2;
  return { first, fromM: middle, toM: middle };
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
  const { u, v, first, wide } = axisOf(row, lay);
  const local = joint.map((p): Local => {
    const [east, north] = [p.east - first.east, p.north - first.north];
    return { s: east * u.east + north * u.north, w: east * v.east + north * v.north };
  });
  for (let i = 0; i + 1 < local.length; i++) {
    const [a, b] = [local[i] as Local, local[i + 1] as Local];
    // Along the middle line, or not reaching it: this segment does not cross the row.
    if (a.w === b.w || Math.sign(a.w) === Math.sign(b.w)) continue;
    const t = a.w / (a.w - b.w);
    const s = a.s + (b.s - a.s) * t;
    const within = withinOf(a, b, lay.deepM / 2);
    if (s < 0 || s > wide || within === null) continue;
    const [fromM, toM] = within.map((share) => a.s + (b.s - a.s) * share).sort((x, y) => x - y);
    const at = { east: first.east + u.east * s, north: first.north + u.north * s };
    return { first: firstNear(row, lay, s), fromM: fromM ?? s, toM: toM ?? s, at, along: u };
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
  const { u } = axisOf(row, lay);
  // The first half's last panel edge and the second half's first, as the row stood.
  const end = cut.first * pitchOf(lay) - lay.gapM;
  const start = cut.first * pitchOf(lay);
  const clear = apartM / 2;
  const [back, on] = [Math.min(0, cut.fromM - clear - end), Math.max(0, cut.toM + clear - start)];
  const over = { both: 0, first: -Math.min(on, clear), second: Math.min(-back, clear) }[by];
  const moved = pieces.map((piece, i) => {
    const way = (i === 0 ? back : on) + over;
    return rowMovedTo(piece, {
      east: piece.at.east + u.east * way,
      north: piece.at.north + u.north * way,
    });
  });
  // The step's own move: the halves' steel stays in step with them, so neither reads as changed away.
  return steelRelaid(
    rowsMoved(split, moved),
    moved.map((piece) => piece.id),
  );
}

/**
 * How much wider than a panel gap a heat gap is at least: rows a panel gap apart have their bars in one
 * piece, and each half's saved place is rounded to the centimetre.
 */
const HEAT_PAST_M = 0.025;

/**
 * How far a half of a row behind may start before its front half: the first legs then still stand under
 * the front row, whose first panel edge a saved leg is measured from.
 */
const BACK_BEFORE_M = 0.45;

/**
 * A heat gap in a table's long bars, `atM` metres from its leading row's first panel edge: each of its
 * rows two panels wide or more that runs over that place split at its own panel gap nearest it, the
 * halves `apartM` apart, or more where a panel gap is near it. The cuts are one change: what a hand
 * placed goes to the halves once all of them stand. The same design where no row runs over it; `null`
 * past the rows a design holds.
 */
export function steelTableSplitAt(
  document: StudioDocument,
  { lead, atM }: { readonly lead: string; readonly atM: number },
  { newId, apartM }: { readonly newId: () => string; readonly apartM: number },
  rules: WiringRules,
  by: SplitBy = 'both',
): StudioDocument | null {
  const { rows, kinds } = panelsOf(document);
  const first = rows.find((row) => row.id === lead);
  if (first === undefined || document.steel === undefined) return document;
  const joined = steelTablesOf(document, document.steel).joined.get(lead) ?? [];
  let placeM = rowStretchOf(first, kinds).fromM + atM;
  const from = new Map<string, RowFrom>();
  let now: StudioDocument | null = document;
  for (const row of [first, ...joined]) {
    const { fromM, longM } = rowStretchOf(row, kinds);
    const own = placeM - fromM;
    const spec = kinds.find((kind) => kind.id === row.kind)?.spec;
    const size = spec === undefined ? null : panelSizeOf(spec, row.way);
    if (now === null || size === null || row.across < 2 || own <= 0 || own >= longM) continue;
    const lay = rowLayOf(row, size);
    const wideM = Math.max(apartM, lay.gapM + HEAT_PAST_M);
    const front = row.way === first.way;
    const cut = rowCutNear(row, lay, front ? own : own + pitchOf(lay) / 2 - BACK_BEFORE_M);
    // The rows behind are cut where the front line was, not where the bars' join stood.
    if (front) placeM = fromM + cut.first * pitchOf(lay);
    const id = newId();
    now = steelSplitAtJoint(now, row, lay, id, cut, wideM, rules, by);
    from.set(row.id, { row, column: 0 }).set(id, { row, column: cut.first });
  }
  return now === null ? null : handsShared(document, now, from);
}

/**
 * The design with a table's rows cut, each hand as it stood before the first cut given to the halves:
 * shared after each cut alone, a half's part would wait on a row that a later cut joins again.
 */
function handsShared(
  before: StudioDocument,
  after: StudioDocument,
  from: ReadonlyMap<string, RowFrom>,
): StudioDocument {
  if (after.steel === undefined || from.size === 0) return after;
  const was = new Map(before.steel?.rows.map((own) => [own.row, own.hand]));
  const rows = after.steel.rows.map((own): SteelRow => {
    const { hand: _hand, ...plain } = own;
    const hand = was.get(from.get(own.row)?.row.id ?? own.row);
    return hand === undefined ? plain : { ...plain, hand };
  });
  return handsCarried(before, { ...after, steel: { ...after.steel, rows } }, from);
}

/** How deep a slab bolt goes: its own length, at most this share of the slab. */
export const boltDepthMm = (anchorMm: number, slabMm: number, share: number): number =>
  Math.min(anchorMm, Math.round(slabMm * share));

import type { StudioDocument } from './document';
import {
  STEEL_KG_M,
  STEEL_LIP_MM,
  STEEL_SIDE_MM,
  STEEL_THICK_MM,
  type SteelOnLine,
  type SteelPart,
  type SteelRow,
  type SteelSize,
} from './steel';
import {
  type LegAt,
  lineIn,
  linesChanged,
  rowHandChanged,
  type SteelRowLines,
} from './steel-edit-lines';
import { steelFollowsFrame } from './steel-edit-rows';
import type { PartScope } from './steel-foot';
import { handSidesOf, legSideOf } from './steel-hand-side';
import { namesEnd } from './steel-leg-places';
import { steelTablesOf } from './steel-tables';

/**
 * Another section for a row's part: a leg, a rafter, a purlin, a brace or a beam — the
 * one part, its row, or every row on its frame (the frame changes then, never each row's hand, so a
 * row nobody changed stays so); and a size a person typed.
 */

/** The leg shapes a person picks from, in the one order every screen shows them. */
export const LEG_SHAPES = ['c', 'strut', 'square', 'box', 'pipe', 'angle', 'u', 'z'] as const;
export type LegShape = (typeof LEG_SHAPES)[number];

/** The parts a section sheet changes, each by itself. */
export type SizedPart = Extract<SteelPart, 'leg' | 'rafter' | 'purlin' | 'brace' | 'beam'>;

/**
 * What *This part* reaches for each part: a leg, a rafter or a brace stands on its line. A purlin runs
 * the whole row, so it has no *This part*; a beam's section is its own, so it has no *All rows*.
 */
export const SIZED_SCOPES: Readonly<Record<SizedPart, readonly PartScope[]>> = {
  leg: ['part', 'row', 'all'],
  rafter: ['part', 'row', 'all'],
  brace: ['part', 'row', 'all'],
  purlin: ['row', 'all'],
  beam: ['part', 'row'],
};

/** Whether a part's kind is one a section sheet sizes (`SIZED_SCOPES`). */
export const isSizedPart = (kind: string): kind is SizedPart => Object.hasOwn(SIZED_SCOPES, kind);

/**
 * One part's own section (*This leg*, *This rafter*, *This brace*): it names its line — a leg its end
 * too — so the lines are written.
 */
export function steelPartSizedHere(
  document: StudioDocument,
  laid: SteelRowLines,
  part: Exclude<SizedPart, 'purlin' | 'beam'>,
  at: LegAt,
  size: SteelSize,
): StudioDocument {
  const leg = part === 'leg';
  return linesChanged(
    document,
    laid,
    (hand) => {
      const line = lineIn(hand, laid, at.line);
      if (line === undefined) return null;
      const place = {
        line: line.id,
        ...(leg && { end: at.end }),
        ...(leg && at.end === 'middle' && { mid: at.mid }),
      };
      const same = (one: SteelOnLine & { readonly part: string }) =>
        one.part === part &&
        one.line === place.line &&
        (!leg || (namesEnd(one.end, at.end) && (at.end !== 'middle' || one.mid === at.mid)));
      const sizes = [...(hand.sizes ?? []).filter((one) => !same(one)), { ...place, part, size }];
      return { ...hand, sizes };
    },
    leg ? legSideOf(at) : at.side,
  );
}

/** Every part of its kind on one row (*This row*): one section for the row, so a part's own gives way. */
export function steelPartSizedRow(
  document: StudioDocument,
  row: string,
  part: Exclude<SizedPart, 'beam'>,
  size: SteelSize,
): StudioDocument {
  return rowHandChanged(
    document,
    row,
    (hand, was) => {
      const others = (hand.sizes ?? []).filter((one) => one.part !== part);
      return { ...hand, was, sizes: [...others, { part, size }] };
    },
    null,
  );
}

/** Whether a row's hand gave a part a section of its own. */
const ownSized = (row: SteelRow, part: SizedPart): boolean =>
  part !== 'beam' &&
  row.hand !== undefined &&
  handSidesOf(row.hand).some((side) => side.sizes?.some((one) => one.part === part) === true);

/** The tables on a row's frame, and how many others keep a part of their own (*1 keeps yours*). */
export function partRowsOf(document: StudioDocument | null, row: string, part: SizedPart) {
  const steel = document?.steel;
  if (document === null || steel === undefined) return { rows: 0, keep: 0 };
  const frame = steel.rows.find((one) => one.row === row)?.frame;
  const leads = new Set(steelTablesOf(document, steel).leads);
  const on = steel.rows.filter((one) => one.frame === frame && leads.has(one.row));
  return {
    rows: on.length,
    keep: on.filter((one) => one.row !== row && ownSized(one, part)).length,
  };
}

/**
 * A part of every row on a row's frame (*All 11 rows*): the frame changes, never each row's hand, so
 * a row nobody changed stays so, and one with a size of its own keeps it — but `row`, the one in hand,
 * which goes with the others.
 */
export function steelPartSizedAll(
  document: StudioDocument,
  row: string,
  part: Exclude<SizedPart, 'beam'>,
  size: SteelSize,
): StudioDocument {
  const steel = document.steel;
  const frame = steel?.rows.find((one) => one.row === row)?.frame;
  if (steel === undefined || frame === undefined) return document;
  const frames = steel.frames.map((one) =>
    one.id === frame ? { ...one, parts: { ...one.parts, [part]: size } } : one,
  );
  return steelFollowsFrame({ ...document, steel: { ...steel, frames } }, row, { sized: part });
}

/** A section a person typed (*Your own size*): four numbers and its weight a metre; `null` outside a reader's ranges. */
export function ownLegSizeOf(
  typed: {
    readonly shape: LegShape;
    readonly h: number;
    readonly b: number;
    readonly t: number;
    readonly lip: number | null;
    readonly kgM: number;
  },
  like: Pick<SteelSize, 'mat' | 'grade'>,
): SteelSize | null {
  const inside = (value: number, range: { readonly min: number; readonly max: number }) =>
    Number.isFinite(value) && value >= range.min && value <= range.max;
  const { shape, h, b, t, lip, kgM } = typed;
  if (!inside(h, STEEL_SIDE_MM) || !inside(b, STEEL_SIDE_MM) || !inside(t, STEEL_THICK_MM))
    return null;
  if (!inside(kgM, STEEL_KG_M) || (lip !== null && !inside(lip, STEEL_LIP_MM))) return null;
  return {
    shape,
    h,
    b,
    t,
    ...(lip === null ? {} : { lip }),
    kgM,
    mat: like.mat,
    grade: like.grade,
    setBy: 'person',
  };
}

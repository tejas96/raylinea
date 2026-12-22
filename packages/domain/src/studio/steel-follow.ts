import { MM_PER_M } from '../format/measurement';
import type { StudioDocument } from './document';
import { panelSizeOf, type RowLay, rowLayOf } from './panel-rows';
import type { PanelRow } from './panels';
import {
  laidInStep,
  laidOf,
  STEEL_PERGOLA_ROWS_READ_MAX,
  type SteelHand,
  type SteelRow,
} from './steel';
import { handChangedOn } from './steel-hand-side';

/**
 * The steel follows the panels' own acts (`T-M05-005`): a row split, cut by *Take out*, pulled at an
 * end, trimmed or copied keeps its steel, in the same change, so one Undo takes both back, and a page
 * with no steel maker can do it. A row's leg lines are metres from its first panel edge, so a piece
 * keeps the lines that stand on it, measured again from its own first edge; what a hand named on a
 * line that went to another piece goes with that line. A row gone leaves its steel aside, not drawn,
 * until the Structure step names it (`steelTidied`).
 *
 * `laid` says whether the steel is in step with the panels. Every piece of a row cut in two or more,
 * like a row left as one piece, keeps the row's own sum, so the Structure step names each as changed
 * (a hand's row as followed here, `steelMarkedHere`). The step's own split takes the sums again
 * (`steelSplitAtJoint`): its pieces are never named.
 */

/** A piece of a row, and where its first panel edge stood along the row it was cut from, in metres. */
export interface RowPiece {
  readonly row: PanelRow;
  readonly fromM: number;
}

/** A line standing on a piece's edge is still on it. */
const EDGE_M = 1e-6;
/** A place along a row, measured again, kept to the millimetre. */
const toMm = (metres: number) => Math.round(metres * MM_PER_M) / MM_PER_M;

/**
 * Where a piece's first panel edge stood along the row it was cut from: a piece stands where its own
 * columns stood, so its middle tells which they were (`rowStretch`).
 */
export function pieceFromM(parent: PanelRow, piece: PanelRow, lay: RowLay): number {
  const pitch = lay.size.alongM + lay.gapM;
  const along = lay.sides[0]?.along;
  const flat = along === undefined ? 0 : along.east ** 2 + along.north ** 2;
  if (along === undefined || flat === 0 || pitch <= 0) return 0;
  const by =
    ((piece.at.east - parent.at.east) * along.east +
      (piece.at.north - parent.at.north) * along.north) /
    flat;
  return Math.round(by / pitch + (parent.across - piece.across) / 2) * pitch;
}

/**
 * Each row in a row's place as a piece of it, on `lay`, the row's own. A piece that kept the row's id
 * and its columns was moved or turned whole: it starts where the row started, however far it went.
 */
export function rowPiecesOf(
  parent: PanelRow,
  rows: readonly PanelRow[],
  lay: RowLay,
): readonly RowPiece[] {
  return rows.map((row) => ({
    row,
    fromM: row.id === parent.id && row.across === parent.across ? 0 : pieceFromM(parent, row, lay),
  }));
}

/** A piece's stretch of the row it was cut from, in metres along it, and the lines standing on it. */
interface Cut {
  readonly row: PanelRow;
  readonly fromM: number;
  readonly lengthM: number;
  readonly lines: ReadonlySet<string>;
}

const holds = ({ fromM, lengthM }: Pick<Cut, 'fromM' | 'lengthM'>, at: number) =>
  at >= fromM - EDGE_M && at <= fromM + lengthM + EDGE_M;

/** A list with nothing left in it is left out. */
const some = <Item>(items: readonly Item[] | undefined): readonly Item[] | undefined =>
  items === undefined || items.length === 0 ? undefined : items;

/** A hand's change, kept on a piece: what names a line keeps it where the line went. */
function handOn(hand: SteelHand, cut: Cut): SteelHand {
  const { row: piece, fromM, lines: ids } = cut;
  const lines = hand.lines
    ?.filter((line) => ids.has(line.id))
    .map((line) => ({ ...line, at: Math.max(0, toMm(line.at - fromM)) }));
  const onPiece = <Item extends { readonly line?: string }>(items: readonly Item[] | undefined) =>
    some(items?.filter((item) => item.line === undefined || ids.has(item.line)));
  const { lines: _lines, sizes, feet, bolts, braces, joins, beams, rods, was, ...rest } = hand;
  const kept = {
    lines: some(lines),
    sizes: onPiece(sizes),
    feet: onPiece(feet),
    bolts: onPiece(bolts),
    braces: typeof braces === 'string' ? braces : some(braces?.filter((one) => ids.has(one.at))),
    joins: some(
      joins
        ?.filter((join) => holds(cut, join.at))
        .map((join) => ({ ...join, at: Math.max(0, toMm(join.at - fromM)) })),
    ),
    beams: some(beams?.filter((beam) => ids.has(beam.from) && ids.has(beam.to))),
    rods: some(rods?.filter((rod) => ids.has(rod))),
  };
  return {
    ...rest,
    ...(kept.lines === undefined ? {} : { lines: kept.lines }),
    ...(kept.sizes === undefined ? {} : { sizes: kept.sizes }),
    ...(kept.feet === undefined ? {} : { feet: kept.feet }),
    ...(kept.bolts === undefined ? {} : { bolts: kept.bolts }),
    ...(kept.braces === undefined ? {} : { braces: kept.braces }),
    ...(kept.joins === undefined ? {} : { joins: kept.joins }),
    ...(kept.beams === undefined ? {} : { beams: kept.beams }),
    ...(kept.rods === undefined ? {} : { rods: kept.rods }),
    was: { ...was, across: piece.across, way: piece.way, up: piece.up },
  };
}

const NO_LINES: ReadonlySet<string> = new Set();

/**
 * The design with the steel of `parent` handed to the pieces it became (`parent`: the row before).
 * No piece at all leaves it to `steelTidied`. `null` where a pergola over the row would hold more
 * rows than a reader takes: a pergola is never cut short.
 */
export function steelSplit(
  document: StudioDocument,
  parent: PanelRow,
  pieces: readonly RowPiece[],
): StudioDocument | null {
  const { steel, panels } = document;
  const before = steel?.rows.find((row) => row.row === parent.id);
  if (steel === undefined || before === undefined || pieces.length === 0) return document;
  const spec = panels?.kinds.find((kind) => kind.id === parent.kind)?.spec;
  const { hand, ...plain } = before;
  const cuts = pieces.map(({ row, fromM }): Cut => {
    const size = spec === undefined ? null : panelSizeOf(spec, row.way);
    // A panel of no known size: every line from the piece's first edge on stays.
    const lengthM = size === null ? Number.POSITIVE_INFINITY : rowLayOf(row, size).wideM;
    const lines = new Set(
      (hand?.lines ?? []).filter((line) => holds({ fromM, lengthM }, line.at)).map(({ id }) => id),
    );
    return { row, fromM, lengthM, lines: hand === undefined ? NO_LINES : lines };
  });
  const steelOf = (cut: Cut): SteelRow => ({
    ...plain,
    row: cut.row.id,
    ...(hand === undefined
      ? {}
      : { hand: handChangedOn(hand, null, (side) => handOn(side, cut)) ?? hand }),
  });
  const ids = pieces.map(({ row }) => row.id);
  const rows = steel.rows.flatMap((row) => (row === before ? cuts.map(steelOf) : [row]));
  const pergolas = steel.pergolas?.map((pergola) =>
    pergola.rows.includes(parent.id)
      ? {
          ...pergola,
          rows: [...new Set(pergola.rows.flatMap((row) => (row === parent.id ? ids : [row])))],
        }
      : pergola,
  );
  if (pergolas?.some((pergola) => pergola.rows.length > STEEL_PERGOLA_ROWS_READ_MAX)) return null;
  return {
    ...document,
    steel: { ...steel, rows, ...(pergolas === undefined ? {} : { pergolas }) },
  };
}

/**
 * The design with steel for each copy of a row that has steel, as on the row it copies: the same
 * frame and the same hand. A copy stands elsewhere, so it takes its own sum where the row's steel was
 * in step with its panels, and the row's old one where it was not, to be named as the row is.
 */
export function steelCopied(
  document: StudioDocument,
  copies: readonly { readonly row: string; readonly of: string }[],
): StudioDocument {
  const { steel, panels } = document;
  if (steel === undefined || copies.length === 0) return document;
  const of = new Map(steel.rows.map((row) => [row.row, row]));
  const rows = new Map((panels?.rows ?? []).map((row) => [row.id, row]));
  const specOf = new Map((panels?.kinds ?? []).map((kind) => [kind.id, kind.spec]));
  const sumOf = (row: PanelRow) => laidOf(row, specOf.get(row.kind));
  const added = copies.flatMap(({ row, of: from }): SteelRow[] => {
    const source = of.get(from);
    if (source === undefined) return [];
    const copy = rows.get(row);
    const original = rows.get(from);
    const inStep =
      copy !== undefined && original !== undefined && laidInStep(source.laid, sumOf(original));
    return [{ ...source, row, laid: inStep ? sumOf(copy) : source.laid }];
  });
  return added.length === 0
    ? document
    : { ...document, steel: { ...steel, rows: [...steel.rows, ...added] } };
}

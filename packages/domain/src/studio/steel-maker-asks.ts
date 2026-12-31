import { MM_PER_M } from '../format/measurement';
import type { StudioDocument } from './document';
import {
  filledCells,
  normalOf,
  panelSizeOf,
  type RowLay,
  type RowSide,
  rowLayOf,
  type Way,
} from './panel-rows';
import { type RowSurface, rowSurfaceOf } from './panel-stand';
import type { PanelKind, PanelRow } from './panels';
import { upOn } from './roof-cuts';
import type { RoofScene, SceneFace } from './roof-scene';
import type { SteelFrame, SteelRow, StudioSteel } from './steel';
import { minus3, plus3, type SteelNote, type SteelTable, times3, type V3 } from './steel-maker';
import {
  type BothWays,
  bandDeepOf,
  bandWideOf,
  type SteelBand,
  type SteelRowAsk,
  type SteelSideAsk,
} from './steel-maker-input';
import {
  type BandLaid,
  clearOf,
  liesAlone,
  nearNotes,
  type TablePanels,
  tablePanelsOf,
  tablesNear,
} from './steel-maker-near';
import { steelTablesOf } from './steel-tables';

/**
 * Each table of panels as the steel maker reads it, from the app's own reading of a row
 * (`rowLayOf`, `rowSurfaceOf`): a row's sides in its own ways, from the low-left corner of its panels'
 * back. Rows that stand as one table of two ways (`steelTablesOf`) become one table, a row of its front
 * leading: its frame and its hand make the table.
 */

const v3 = (way: Way): V3 => [way.east, way.north, way.up];

/** A row laid out on its surface, with the facts of its panel. */
interface Laid {
  readonly row: PanelRow;
  readonly kind: PanelKind;
  readonly lay: RowLay;
  readonly surface: RowSurface;
  readonly roof: number;
}

/**
 * The low-left corner of a side's panels, on their back: its middle stands where the 3D model puts
 * the panels (`panelUpM`), less half the table along the row and up its tilt.
 */
function cornerOf({ row, lay, surface }: Laid, side: RowSide): V3 {
  const out = normalOf(surface.ground);
  const east = row.at.east + side.off.east;
  const north = row.at.north + side.off.north;
  const square = side.off.east * out.east + side.off.north * out.north + side.off.up * out.up;
  const over = (row.low.metres + lay.riseM / 2 + square) / Math.max(out.up, 1e-6);
  const middle: V3 = [east, north, upOn(surface.deck, { east, north }) + over];
  const wide = bandWideOf(lay);
  const deep = bandDeepOf(lay);
  return minus3(middle, plus3(times3(v3(side.along), wide / 2), times3(v3(side.up), deep / 2)));
}

/** Where a clamp may hold the panel, from its datasheet; `null` until both ends of its range are known. */
function clampOf({ spec }: PanelKind): SteelBand['clamp'] {
  const { clampFromMm: from, clampToMm: to } = spec;
  if (from === undefined || from === null || to === undefined || to === null) return null;
  return { fromM: from / MM_PER_M, toM: to / MM_PER_M, shortSide: spec.clampShortSide === true };
}

function bandOf(laid: Laid, side: number, at: { x: number; s: number }): BandLaid {
  const { row, lay, kind } = laid;
  const holes = kind.spec.holeSpacingMm;
  const perSide = row.across * row.up;
  const filled = new Set(
    filledCells(row)
      .filter((cell) => Math.floor(cell / perSide) === side)
      .map((cell) => cell - side * perSide),
  );
  return {
    ...at,
    size: lay.size,
    gapM: lay.gapM,
    across: row.across,
    tiers: row.up,
    filled,
    panelKg: kind.spec.weightKg,
    holeSpacingM: holes === undefined || holes === null ? null : holes / MM_PER_M,
    frameMm: kind.spec.frameMm ?? null,
    clamp: clampOf(kind),
  };
}

function sidesOf(laid: Laid, joined: readonly Laid[], near: readonly TablePanels[]) {
  return laid.lay.sides.map((side, k): SteelSideAsk => {
    const table: SteelTable = {
      corner: cornerOf(laid, side),
      a: v3(side.along),
      u: v3(side.up),
      n: v3(side.normal),
      deck: laid.surface.deck,
    };
    const bands = [bandOf(laid, k, { x: 0, s: 0 })];
    for (const other of joined) {
      const own = other.lay.sides[0];
      if (own === undefined) continue;
      // The table's other rows, in the lead's own ways: they lie on one plane.
      const off = minus3(cornerOf(other, own), table.corner);
      const x = off[0] * table.a[0] + off[1] * table.a[1] + off[2] * table.a[2];
      const s = off[0] * table.u[0] + off[1] * table.u[1] + off[2] * table.u[2];
      bands.push(bandOf(other, 0, { x, s }));
    }
    const clear = clearOf(table, bands, near);
    return { table, bands: bands.map((band, i) => ({ ...band, clear: clear[i] as BothWays })) };
  });
}

/** The outline of each of a row's sides, on its panels' back. */
const ringsOf = (laid: Laid): V3[][] =>
  laid.lay.sides.map((side) => {
    const corner = cornerOf(laid, side);
    const along = times3(v3(side.along), bandWideOf(laid.lay));
    const up = times3(v3(side.up), bandDeepOf(laid.lay));
    const far = plus3(corner, along);
    return [corner, far, plus3(far, up), plus3(corner, up)];
  });

function laidOf(
  document: StudioDocument,
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  row: PanelRow,
): Laid | null {
  const kind = document.panels?.kinds.find((each) => each.id === row.kind);
  const roof = document.roofs.findIndex((each) => each.id === row.on);
  const size = kind === undefined ? null : panelSizeOf(kind.spec, row.way);
  if (kind === undefined || roof < 0 || size === null) return null;
  const surface = rowSurfaceOf(scene, roof, row.at);
  return { row, kind, roof, surface, lay: rowLayOf(row, size, surface.ground) };
}

/** The side of its roof a row lies on, as the model draws it; `null` on a flat roof. */
function faceOf(scene: Pick<RoofScene, 'faces'>, { roof, surface }: Laid): SceneFace | null {
  if (surface.side === null) return null;
  return scene.faces.filter((face) => face.roof === roof)[surface.side] ?? null;
}

const frameOf = (steel: StudioSteel, own: SteelRow): SteelFrame | undefined =>
  steel.frames.find((frame) => frame.id === own.frame);

/**
 * The own frame or hand of a table's other rows, which the table does not use: its leading row's hand
 * holds every change of the table, so any hand on another is never read.
 */
function joinedNotes(own: SteelRow, others: readonly SteelRow[]): SteelNote[] {
  const notes: SteelNote[] = [];
  for (const other of others) {
    if (other.frame !== own.frame)
      notes.push({ kind: 'joined_own', row: other.row, what: 'frame' });
    if (other.hand !== undefined) notes.push({ kind: 'joined_own', row: other.row, what: 'hand' });
  }
  return notes;
}

/** A table as it lies: its rows, the one that leads it first, and its panels as the frame beside it meets them. */
interface TableLaid {
  readonly rows: readonly [Laid, ...Laid[]];
  readonly panels: TablePanels;
}

/** Every table the maker makes, as it lies, by the row that leads it. */
export function steelTablesLaid(
  document: StudioDocument,
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  steel: StudioSteel,
  { leads, joined } = steelTablesOf(document, steel),
): ReadonlyMap<string, TableLaid> {
  const byId = new Map((document.panels?.rows ?? []).map((row) => [row.id, row]));
  const tables = new Map<string, TableLaid>();
  for (const lead of leads) {
    const row = byId.get(lead);
    const first = row === undefined ? null : laidOf(document, scene, row);
    if (first === null) continue;
    const others = (joined.get(lead) ?? []).flatMap((each) => laidOf(document, scene, each) ?? []);
    const rows = [first, ...others] as const;
    const table = { lead, roof: first.roof, sideways: liesAlone(rows.map(({ lay }) => lay)) };
    tables.set(lead, { rows: [...rows], panels: tablePanelsOf(table, rows.flatMap(ringsOf)) });
  }
  return tables;
}

/** One table's ask; `null` where its frame is gone. */
function askOf(
  scene: Pick<RoofScene, 'faces'>,
  table: {
    readonly own: SteelRow;
    readonly laid: TableLaid['rows'];
    readonly joinedOwn: readonly SteelRow[];
    readonly near: readonly TablePanels[];
  },
  steel: StudioSteel,
  index: number,
): SteelRowAsk | null {
  const { own, near } = table;
  const frame = frameOf(steel, own);
  const [laid, ...others] = table.laid;
  if (frame === undefined) return null;
  const ask: SteelRowAsk = {
    rows: [own.row, ...others.map((each) => each.row.id)],
    index,
    roof: laid.roof,
    hold: laid.row.hold,
    form: laid.row.form,
    lowM: laid.row.low.metres,
    sides: sidesOf(laid, others, near),
    ridgeGapM: laid.lay.ridgeGapM,
    frame,
    hand: own.hand ?? null,
    face: faceOf(scene, laid),
  };
  return { ...ask, notes: [...joinedNotes(own, table.joinedOwn), ...nearNotes(ask)] };
}

/**
 * Every table of the design's rows with steel, in the order of `steel.rows`; with `only`, the tables
 * of those rows alone, in that order (the rows in sight first). A row whose panel, roof or frame is
 * gone is passed by: it is not drawn, and is dropped once the Structure step names it (`steelTidied`).
 */
export function steelAsksOf(
  document: StudioDocument,
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  steel: StudioSteel,
  only?: readonly string[],
): SteelRowAsk[] {
  const steelOf = new Map(steel.rows.map((own) => [own.row, own]));
  const tables = steelTablesOf(document, steel);
  // A row joined to another is asked as the table that one leads.
  const order =
    only === undefined ? tables.leads : new Set(only.map((id) => tables.leadOf.get(id) ?? id));
  // The ones not asked too: a bar stops short of the frame beside it.
  const laid = steelTablesLaid(document, scene, steel, tables);
  const all = [...laid.values()].map(({ panels }) => panels);
  const asks: SteelRowAsk[] = [];
  for (const id of order) {
    const table = laid.get(id);
    const own = steelOf.get(id);
    if (table === undefined || own === undefined) continue;
    const joinedOwn = (tables.joined.get(id) ?? []).flatMap((each) => steelOf.get(each.id) ?? []);
    const near = tablesNear(table.panels, all);
    const ask = askOf(scene, { own, laid: table.rows, joinedOwn, near }, steel, asks.length);
    if (ask !== null) asks.push(ask);
  }
  return asks;
}

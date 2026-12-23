import type { PanelMarketFacts } from '../format/panel-facts';
import type { StudioDocument } from './document';
import { objectsOf } from './objects-edit';
import { holdAt } from './panel-holds';
import { type PanelSize, panelSizeOf, panelsIn, type RowGround, rowLayOf } from './panel-rows';
import { rowsWithout } from './panel-rows-cut';
import type { PanelRow, StudioPanels } from './panels';
import { PANEL_ROWS_MAX, panelsOf } from './panels-edit';
import { type RowChange, rowPiecesOf } from './row-pieces';
import { objectKindOf, type SiteObject } from './site-objects';
import { steelSplit } from './steel-follow';
import { wiringSplit } from './wiring-follow';
import type { WiringRules } from './wiring-lengths';
import { type StoodThing, stoodNamed } from './wiring-things';

/**
 * Panels that no longer fit (`T-M05-004`, S28, G12): the roof or a thing changed after they were
 * placed. The studio marks them and asks; each way out is one change, and nothing goes without a yes.
 */
export type PanelFaultWhy =
  /** Its roof holds no panel: its material or its shape. */
  | 'no_panels'
  /** Off the roof, or across two of its sides. */
  | 'off'
  /** Over the edge gap. */
  | 'edge'
  /** On a thing, or inside its gap. */
  | 'thing'
  /** On a panel of another row. */
  | 'row'
  /** On an area a person keeps free. */
  | 'free'
  /** On a lightning rod. */
  | 'rod'
  /** On an inverter, or on the place before it. */
  | 'box'
  /** On a battery, or on the place before it. */
  | 'battery';

export interface PanelFault {
  readonly row: string;
  readonly cell: number;
  readonly why: PanelFaultWhy;
  /** The thing, the row or the area it stands on, by id. */
  readonly with?: string;
}

/** Nothing ever stands over these, however high: they open to the sky. */
export const OPENS_UP: ReadonlySet<string> = new Set([
  'roof_hatch',
  'skylight',
  'turbo_vent',
  'vent_pipe',
  'chimney',
]);
export const opensUp = (object: SiteObject): boolean => OPENS_UP.has(objectKindOf(object.kind));
/** It makes its heat of the sun: nothing stands over it, and no row offered shades it. */
export const needsSun = (object: SiteObject): boolean =>
  objectKindOf(object.kind) === 'solar_heater';
/** Nothing stands over it: it opens to the sky, or it needs the sun itself. */
export const keepsItsSky = (object: SiteObject): boolean => opensUp(object) || needsSun(object);

/** The panels that no longer fit, as one question asks of them. */
export interface PanelsCut {
  readonly count: number;
  /** Their rows, by id, and the roofs those stand on. */
  readonly rows: ReadonlySet<string>;
  readonly roofs: readonly string[];
  /** What is in the way of most of them. */
  readonly why: PanelFaultWhy;
  /** The one thing that is, by id; `null` for any other reason. */
  readonly thing: string | null;
  /** The inverter or the battery that is. */
  readonly stood: StoodThing | null;
  /** Not all of them have that one reason. */
  readonly mixed: boolean;
}

/** The first of these is said where two reasons hold as many panels each. */
const WHY_ORDER: readonly PanelFaultWhy[] = [
  'no_panels',
  'off',
  'edge',
  'thing',
  'box',
  'battery',
  'rod',
  'free',
  'row',
];

/** The question over some faults; `null` with none. */
export function panelsCutOf(
  faults: readonly PanelFault[],
  rows: readonly PanelRow[],
): PanelsCut | null {
  if (faults.length === 0) return null;
  const counted = new Map<string, { readonly fault: PanelFault; count: number }>();
  // Off the roof and over its edge gap is one reason: the edge came in under the panels.
  const past = faults.some((fault) => fault.why === 'off') ? 'off' : 'edge';
  for (const each of faults) {
    const fault: PanelFault =
      each.why === 'off' || each.why === 'edge' ? { ...each, why: past } : each;
    const key = fault.why === 'thing' ? `thing:${fault.with}` : fault.why;
    const held = counted.get(key);
    if (held === undefined) counted.set(key, { fault, count: 1 });
    else held.count += 1;
  }
  const place = ({ fault }: { readonly fault: PanelFault }) => WHY_ORDER.indexOf(fault.why);
  const [most] = [...counted.values()].sort((a, b) => b.count - a.count || place(a) - place(b));
  if (most === undefined) return null;
  const { why, with: by = null } = most.fault;
  const cut = new Set(faults.map((fault) => fault.row));
  return {
    count: faults.length,
    rows: cut,
    roofs: [...new Set(rows.filter((row) => cut.has(row.id)).map((row) => row.on))],
    why,
    thing: why === 'thing' ? by : null,
    stood: by === null ? null : stoodNamed(by),
    mixed: counted.size > 1,
  };
}

/** The ground a row stands on, as the model has it: a sloped side lays its panels along itself. */
export type GroundUnderRow = (row: PanelRow) => RowGround;

const NO_SIZE: PanelSize = { alongM: 1, upM: 1 };

/** The rows with the panels that no longer fit taken out; a row cut in two becomes two. */
function rowsAfterCut(
  panels: StudioPanels,
  faults: readonly PanelFault[],
  groundUnder: GroundUnderRow,
  newId: () => string,
): { readonly rows: readonly PanelRow[]; readonly cuts: readonly RowChange[] } {
  const gone = new Map<string, Set<number>>();
  for (const { row, cell } of faults) gone.set(row, (gone.get(row) ?? new Set()).add(cell));
  const kinds = new Map(panels.kinds.map((kind) => [kind.id, kind]));
  const cuts: RowChange[] = [];
  const rows = panels.rows.flatMap((row): readonly PanelRow[] => {
    const cells = gone.get(row.id);
    if (cells === undefined) return [row];
    const spec = kinds.get(row.kind)?.spec;
    const size = (spec === undefined ? null : panelSizeOf(spec, row.way)) ?? NO_SIZE;
    const lay = rowLayOf(row, size, groundUnder(row));
    const left = rowsWithout(row, lay, cells, 1).map((each, i) => ({
      ...each,
      id: i === 0 ? row.id : newId(),
    }));
    cuts.push({ parent: row, pieces: rowPiecesOf(row, left, lay) });
    return left;
  });
  return { rows, cuts };
}

/**
 * *Take out 2*: the design without the panels that no longer fit, and with `more` in their place
 * (*Place 2 elsewhere*); `null` past the most rows a design holds, or a pergola over them. Each piece
 * of a row keeps the steel that stands on it (`steel-follow.ts`) and its panels' strings
 * (`wiring-follow.ts`).
 */
export function panelsTakenOut(
  document: StudioDocument,
  faults: readonly PanelFault[],
  groundUnder: GroundUnderRow,
  newId: () => string,
  rules: WiringRules,
  more: readonly PanelRow[] = [],
): StudioDocument | null {
  const panels = panelsOf(document);
  const cut = rowsAfterCut(panels, faults, groundUnder, newId);
  const rows = [...cut.rows, ...more];
  if (rows.length > PANEL_ROWS_MAX) return null;
  const taken = wiringSplit({ ...document, panels: { ...panels, rows } }, cut.cuts, rules);
  return cut.cuts.reduce<StudioDocument | null>(
    (at, { parent, pieces }) => (at === null ? null : steelSplit(at, parent, pieces)),
    taken,
  );
}

/** The rows that stay once *Take out* took its panels, before anyone said yes to it. */
export const rowsTakenOut = (
  document: StudioDocument,
  faults: readonly PanelFault[],
  groundUnder: GroundUnderRow,
  newId: () => string,
): readonly PanelRow[] => rowsAfterCut(panelsOf(document), faults, groundUnder, newId).rows;

/** How many panels *Take out* takes: both sides of a tent go together. */
export function takenOutCount(
  document: StudioDocument,
  faults: readonly PanelFault[],
  groundUnder: GroundUnderRow,
): number {
  const panels = panelsOf(document);
  const before = panels.rows.reduce((sum, row) => sum + panelsIn(row), 0);
  const left = rowsAfterCut(panels, faults, groundUnder, () => '').rows;
  return before - left.reduce((sum, row) => sum + panelsIn(row), 0);
}

const CM = 100;

/**
 * How high a row's low edge must stand for it to go over the thing it was cut by; `null` where none
 * may: the thing opens to the sky, or the frame would pass the highest one offered.
 */
export function lowOver(
  document: StudioDocument,
  thing: string,
  facts: Pick<PanelMarketFacts, 'overLidM' | 'walkUnderMaxM'>,
): number | null {
  const object = objectsOf(document).find((each) => each.id === thing);
  if (object === undefined || keepsItsSky(object)) return null;
  const lowM = Math.ceil((object.height.metres + facts.overLidM) * CM) / CM;
  return lowM <= facts.walkUnderMaxM ? lowM : null;
}

/** *Raise the row over it*: these rows with their low edge at a height. */
export function rowsRaised(
  document: StudioDocument,
  rows: ReadonlySet<string>,
  lowM: number,
): StudioDocument {
  const panels = panelsOf(document);
  const raised = panels.rows.map((row) =>
    rows.has(row.id) && row.low.metres < lowM
      ? { ...row, hold: holdAt(row.hold, lowM), low: { metres: lowM, setBy: 'person' as const } }
      : row,
  );
  return { ...document, panels: { ...panels, rows: raised } };
}

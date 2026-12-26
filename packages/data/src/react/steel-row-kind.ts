import {
  floorOn,
  type PanelFacts,
  roofMaterialNow,
  type SteelPick,
  type SteelStepEvent,
  type StudioDocument,
  type TableMaker,
  tableMakerOf,
} from '@raylinea/domain';
import {
  ROOF_RAIL_BARS,
  type SteelMade,
  type SteelRowMade,
  spotCodeOf,
  tableHoldsOf,
} from '@raylinea/domain/studio-kernel';
import { postsRowOf, steelRowAt } from './steel-number-of';
import { steelPickOfBar } from './steel-pick';
import type { SteelRowHeldView } from './steel-rows-view';

/**
 * What a row of steel is, by the maker that makes it: which sheet its numbers open, and what a row with no
 * numbers of its own says. Only a frame on legs reads a spacing, ends, purlins, braces and a wind shield;
 * a row on the roof's rails has its rails' supports, a pergola its posts, and every other frame lays its
 * parts by itself.
 */

/** The design now, and the steel as the maker answered it. */
interface RowAsked {
  readonly document: StudioDocument | null;
  readonly made: SteelMade | null;
}

/** The maker of table `table`; `null` where the design has none of it, or its row is held no known way. */
export function rowMakerOf({ document, made }: RowAsked, table: number): TableMaker | null {
  const at = steelRowAt(document, made, table);
  const row = document?.panels?.rows.find((one) => one.id === at?.own.row);
  return at === null || row === undefined ? null : tableMakerOf(row.hold, at.frame.ready);
}

/** The first rail on the roof of table `table`, as a finger would pick it; `null` for one with none. */
function railPickOf(made: SteelMade | null, table: number): SteelPick | null {
  const range = made?.rows[table]?.bars;
  if (made === null || range === undefined) return null;
  for (let bar = range[0]; bar < range[1]; bar++)
    if (ROOF_RAIL_BARS.has(made.bars.kind[bar] as number)) return steelPickOfBar(made, bar);
  return null;
}

/** Whether a table's rail-less row waits: a clamp point of it has no rib. */
const offRibs = (made: SteelMade | null, table: number): boolean =>
  made?.rows[table]?.notes.some((note) => note.kind === 'no_rib') === true;

/**
 * What opening row `table` opens: its numbers; for a row on the roof's rails their supports (`R14`), for a
 * pergola's its posts, and for a rail-less one off the ribs its points. From All steel, the first two come
 * back to it.
 */
export function rowOpened(asked: RowAsked, table: number, fromList: boolean): SteelStepEvent {
  const from = fromList ? 'rows' : null;
  const rail = railPickOf(asked.made, table);
  if (rail !== null) return { type: 'open_rails', pick: rail, from };
  if (rowMakerOf(asked, table) === 'pergola') return { type: 'open_frame', frame: 'pergola' };
  if (offRibs(asked.made, table)) return { type: 'open_frame', frame: 'ribs' };
  return { type: 'open_row', row: table, from };
}

/**
 * Of the rows ticked, those one change goes to: the rows on legs; with none, those on the roof's rails.
 * No other row has a number to set.
 */
export function rowsToChange(asked: RowAsked, picked: readonly number[]): readonly number[] {
  const legs = picked.filter((table) => rowMakerOf(asked, table) === 'frame');
  return legs.length > 0 ? legs : picked.filter((table) => railPickOf(asked.made, table) !== null);
}

const SCREW = spotCodeOf('screw');

/** The small parts of a table that are screws. */
function screwsOf(made: SteelMade, row: SteelRowMade): number {
  let screws = 0;
  for (let i = row.spots[0]; i < row.spots[1]; i++) if (made.spots.kind[i] === SCREW) screws += 1;
  return screws;
}

/** How wide the stretch of a panel's long side its maker lets clamps stand on is; `null`: not known. */
export function clampRangeMm(spec: PanelFacts | undefined): number | null {
  const [from, to] = [spec?.clampFromMm ?? null, spec?.clampToMm ?? null];
  return from === null || to === null ? null : to - from;
}

/** What holds a row with no numbers of its own to set. */
export function rowHeldOf(asked: RowAsked, table: number): SteelRowHeldView | null {
  const { document, made } = asked;
  const at = steelRowAt(document, made, table);
  const row = made?.rows[table];
  if (document === null || made === null || at === null || row === undefined) return null;
  const panels = document.panels?.rows.find((one) => one.id === at.own.row);
  const spec = document.panels?.kinds.find((kind) => kind.id === panels?.kind)?.spec;
  const roof = document.roofs.find((one) => one.id === panels?.on);
  const holds = tableHoldsOf(made, row);
  const clampedTo = holds.brackets + holds.seamClamps;
  return {
    kind: 'held',
    ...holds,
    ready: at.frame.ready,
    postsOf: postsRowOf(made, row),
    bracket:
      at.frame.railless === undefined || clampedTo === 0
        ? null
        : {
            screws: Math.round(screwsOf(made, row) / clampedTo),
            seam: roof !== undefined && roofMaterialNow(roof) === 'standing_seam',
            ribM:
              (panels === undefined ? undefined : floorOn(document, panels.on))?.ribM?.metres ??
              null,
            rangeMm: clampRangeMm(spec),
          },
  };
}

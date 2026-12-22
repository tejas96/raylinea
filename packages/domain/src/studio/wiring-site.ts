import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { panelMiddle, panelSizeOf, type RowLay, rowLayOf } from './panel-rows';
import type { PanelKind, PanelRow } from './panels';
import { type PanelAt, type RowsRead, rowsRead } from './wiring-runs';

/**
 * What a string asks of the panels it joins (`T-M05-006`): where each stands, its model, and the way it
 * looks. Read off the design's rows once for a change; a row is laid out only when it is asked about.
 */

/** Panels on one string look the same way, and tilt the same, within this. */
export const SAME_WAY_DEG = 5;
const FULL_TURN = 360;
const HALF_TURN = 180;

export interface WiringSite extends RowsRead {
  /** Where the panel's middle stands, seen from above; its row's middle while its size is not known. */
  readonly spot: (panel: PanelAt) => GroundPoint;
  readonly kind: (panel: PanelAt) => PanelKind | undefined;
  /** Two panels may share a string: one roof, one model, one way and one tilt. */
  readonly alike: (a: PanelAt, b: PanelAt) => boolean;
}

/** How far apart two compass ways are: 358° and 2° are 4° apart. */
export const turnBetween = (a: number, b: number): number => {
  const by = Math.abs(a - b) % FULL_TURN;
  return Math.min(by, FULL_TURN - by);
};

/** The compass way a panel looks: a tent's second side looks back. */
export const wayOfPanel = (row: PanelRow, cell: number): number =>
  row.turnDeg + (cell < row.across * row.up ? 0 : HALF_TURN);

/** Metres as near as this are the same: the first one stays, so a design is cut the same way each time. */
export const HAIR_M = 1e-6;

const NOWHERE: GroundPoint = { east: 0, north: 0 };

export function wiringSiteOf({ panels }: Pick<StudioDocument, 'panels'>): WiringSite {
  const read = rowsRead(panels?.rows ?? []);
  const kinds = new Map((panels?.kinds ?? []).map((kind) => [kind.id, kind]));
  const lays = new Map<string, RowLay | null>();
  const spots = new Map<string, GroundPoint[]>();
  const layOf = (row: PanelRow): RowLay | null => {
    const held = lays.get(row.id);
    if (held !== undefined) return held;
    const spec = kinds.get(row.kind)?.spec;
    const size = spec === undefined ? null : panelSizeOf(spec, row.way);
    const lay = size === null ? null : rowLayOf(row, size);
    lays.set(row.id, lay);
    return lay;
  };
  return {
    ...read,
    spot: ({ row: id, cell }) => {
      const held = spots.get(id) ?? [];
      const known = held[cell];
      if (known !== undefined) return known;
      const row = read.row(id);
      if (row === undefined) return NOWHERE;
      const lay = layOf(row);
      const at = lay === null ? row.at : panelMiddle(row, lay, cell);
      held[cell] = at;
      spots.set(id, held);
      return at;
    },
    kind: ({ row }) => kinds.get(read.row(row)?.kind ?? ''),
    alike: (a, b) => {
      const [one, other] = [read.row(a.row), read.row(b.row)];
      if (one === undefined || other === undefined) return false;
      if (one === other)
        return turnBetween(wayOfPanel(one, a.cell), wayOfPanel(one, b.cell)) <= SAME_WAY_DEG;
      return (
        one.on === other.on &&
        one.kind === other.kind &&
        Math.abs(one.tilt.degrees - other.tilt.degrees) <= SAME_WAY_DEG &&
        turnBetween(wayOfPanel(one, a.cell), wayOfPanel(other, b.cell)) <= SAME_WAY_DEG
      );
    },
  };
}

const gap = (a: GroundPoint, b: GroundPoint): number =>
  Math.hypot(a.east - b.east, a.north - b.north);

/** How far apart two panels stand, seen from above. */
export const spotsApart = ({ spot }: WiringSite, a: PanelAt, b: PanelAt): number =>
  gap(spot(a), spot(b));

/** How far it is from the first panel of a string to its last, panel by panel. */
export const lengthOfWalk = (panels: readonly PanelAt[], { spot }: WiringSite): number => {
  const spots = panels.map(spot);
  return spots.reduce((sum, at, i) => sum + (i === 0 ? 0 : gap(spots[i - 1] ?? at, at)), 0);
};

/** Where a panel goes into a string with the least more cable: the place, and the metres it adds. */
export interface PlaceIn {
  readonly at: number;
  readonly moreM: number;
}

/** The best place of a panel in a string: between two neighbours, or at an end. */
export function placeInString(
  panels: readonly PanelAt[],
  panel: PanelAt,
  { spot }: WiringSite,
): PlaceIn {
  const here = spot(panel);
  let best: PlaceIn = { at: 0, moreM: 0 };
  let before: { readonly spot: GroundPoint; readonly farM: number } | null = null;
  for (const [i, each] of panels.entries()) {
    const at = spot(each);
    const farM = gap(at, here);
    const moreM = before === null ? farM : before.farM + farM - gap(before.spot, at);
    // A hair, so of places as near the first one found stays: the first end, then between
    // neighbours, then the last end.
    if (before === null || moreM < best.moreM - HAIR_M) best = { at: i, moreM };
    before = { spot: at, farM };
  }
  return before !== null && before.farM < best.moreM - HAIR_M
    ? { at: panels.length, moreM: before.farM }
    : best;
}

/** A string with one panel more, at its best place. */
export function withPanel(
  panels: readonly PanelAt[],
  panel: PanelAt,
  site: WiringSite,
): readonly PanelAt[] {
  const { at } = placeInString(panels, panel, site);
  return [...panels.slice(0, at), panel, ...panels.slice(at)];
}

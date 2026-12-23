import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { cellPlace, cellsOf, panelMiddle, panelSizeOf, type RowLay, rowLayOf } from './panel-rows';
import type { PanelKind, PanelRow, StudioPanels } from './panels';
import { between } from './roof-shape';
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
      // A string of an older save may name a place its row has no side for any more.
      const on = lay !== null && cellPlace(lay, cell).side < lay.sides.length;
      const at = on ? panelMiddle(row, lay, cell) : row.at;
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

/** Some panels in groups that may share a string: those of another model or that look another way apart. */
export function alikeOf(
  { alike }: Pick<WiringSite, 'alike'>,
  panels: readonly PanelAt[],
): readonly (readonly PanelAt[])[] {
  const groups: PanelAt[][] = [];
  for (const panel of panels) {
    const group = groups.find(([first]) => first !== undefined && alike(first, panel));
    if (group === undefined) groups.push([panel]);
    else group.push(panel);
  }
  return groups;
}

/** How far apart two panels stand, seen from above. */
export const spotsApart = ({ spot }: WiringSite, a: PanelAt, b: PanelAt): number =>
  between(spot(a), spot(b));

/** How far it is from the first panel of a string to its last, panel by panel. */
export const lengthOfWalk = (panels: readonly PanelAt[], { spot }: WiringSite): number => {
  const spots = panels.map(spot);
  return spots.reduce((sum, at, i) => sum + (i === 0 ? 0 : between(spots[i - 1] ?? at, at)), 0);
};

/** A panel farther than this from the end of a string is not beside it: a walkway or a roof lies between. */
const BESIDE_M = 3;

/**
 * The cable for a panel at an end of its string, so far from that end. The string's other cable comes to its
 * end and goes on beside it, so what lies farther than the next panel is paid there and back.
 */
const endMoreM = (farM: number): number => farM + Math.max(0, farM - BESIDE_M);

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
    const farM = between(at, here);
    const moreM = before === null ? endMoreM(farM) : before.farM + farM - between(before.spot, at);
    // A hair, so of places as near the first one found stays: the first end, then between
    // neighbours, then the last end.
    if (before === null || moreM < best.moreM - HAIR_M) best = { at: i, moreM };
    before = { spot: at, farM };
  }
  const lastM = before === null ? 0 : endMoreM(before.farM);
  return before !== null && lastM < best.moreM - HAIR_M
    ? { at: panels.length, moreM: lastM }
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

const W_PER_KW = 1000;

/** All panels of a design, in kW. */
export function siteKw({
  panels,
}: {
  readonly panels?: Pick<StudioPanels, 'kinds' | 'rows'> | undefined;
}): number {
  const watts = new Map((panels?.kinds ?? []).map(({ id, spec }) => [id, spec.watt ?? 0]));
  const all = (panels?.rows ?? []).reduce(
    (sum, row) => sum + (watts.get(row.kind) ?? 0) * (cellsOf(row) - row.out.length),
    0,
  );
  return all / W_PER_KW;
}

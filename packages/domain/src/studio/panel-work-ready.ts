import type { Coordinate } from '../format/areas';
import type { PanelMarketFacts } from '../format/panel-facts';
import type { StudioDocument } from './document';
import { savedPoint } from './ground';
import { wayOf } from './panel-cross-ways';
import { type RowsCheck, rowsCheckOf } from './panel-faults';
import { liesOnSlope } from './panel-holds';
import { panelSizeOf, type RowGround, type RowLay, rowLayOf } from './panel-rows';
import { rowSurfaceOf } from './panel-stand';
import { winterGapOf } from './panel-winter-gap';
import { type HandRound, handRoundOf } from './panel-work-hand';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import type { RoofFacts } from './roof-levels';
import type { RoofScene } from './roof-scene';
import { roofSceneOf } from './roof-scene-build';
import { roofsWorked } from './roof-worked';
import type { RowStop } from './row-hand';

/** The design as a row is taken in hand on it. */
export interface HandDesign {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly panel: PanelMarketFacts;
  readonly place: Coordinate;
  readonly year: number;
}

/**
 * A row ready to be changed by hand, alone or with the others picked with it
 * (S31): the roofs, the things and the rows that stay are read once, so each move after costs the rows
 * in hand alone.
 */
export interface HandReady {
  readonly design: HandDesign;
  readonly row: PanelRow;
  /** The rows in hand with it. */
  readonly others: readonly PanelRow[];
  /** Every row in hand as it stands once the first one stands as asked: they go along with it. */
  readonly allAt: (row: PanelRow) => readonly PanelRow[];
  readonly lay: RowLay;
  readonly round: HandRound;
  readonly ground: RowGround;
  readonly scene: RoofScene;
  /** It lies flat on a sloped side: it has no turn of its own there. */
  readonly sloped: boolean;
  /** The least way between it and the row behind it, with no winter shade from the one in front. */
  readonly gapM: number;
  /** Why the rows in hand do not fit with the first one as it is asked about; `null` where they do. */
  readonly stops: (row: PanelRow) => RowStop | null;
  /** The same of any of them, each as it is asked about. */
  readonly stopsAll: (rows: readonly PanelRow[]) => RowStop | null;
  /** Each of their panels that does not fit, as they are asked about. */
  readonly faultsOf: RowsCheck;
}

/** The rows that go along with the first one, from where it stood to where it stands. */
const goneAlong =
  (from: PanelRow, others: readonly PanelRow[]) =>
  (row: PanelRow): readonly PanelRow[] => {
    const by = { east: row.at.east - from.at.east, north: row.at.north - from.at.north };
    if (others.length === 0 || (by.east === 0 && by.north === 0)) return [row, ...others];
    const went = others.map((each): PanelRow => {
      const at = savedPoint({ east: each.at.east + by.east, north: each.at.north + by.north });
      return { ...each, at, setBy: 'person' };
    });
    return [row, ...went];
  };

export function handReadyOf(
  design: HandDesign,
  id: string,
  beside: readonly string[] = [],
): HandReady | null {
  const { document, facts, panel, place } = design;
  const { rows, kinds } = panelsOf(document);
  const row = rows.find((each) => each.id === id);
  const spec = kinds.find((kind) => kind.id === row?.kind)?.spec;
  const size = row === undefined || spec === undefined ? null : panelSizeOf(spec, row.way);
  if (row === undefined || size === null) return null;
  const scene = roofSceneOf(document, facts, roofsWorked(document, facts, place.latitude));
  const groundUnder = (each: PanelRow) => {
    const roof = document.roofs.findIndex((one) => one.id === each.on);
    return rowSurfaceOf(scene, roof, each.at).ground;
  };
  const wayM = wayOf(document, panel);
  const along = new Set(beside);
  const others = rows.filter((each) => along.has(each.id) && each.id !== id);
  const round = handRoundOf({ document, facts, groundUnder, wayM, beside: along }, row);
  if (round === null) return null;
  const allAt = goneAlong(row, others);
  const check = rowsCheckOf({ document, facts, panel, scene }, new Set([id, ...along]));
  // Rows that do not fit already may still be moved, so long as they fit no worse.
  const before = check([row, ...others]).length;
  const stopsAll = (all: readonly PanelRow[]): RowStop | null => {
    const faults = check(all, before);
    const [first] = faults;
    if (first === undefined || faults.length <= before) return null;
    return { why: first.why, with: first.with ?? null };
  };
  const ground = groundUnder(row);
  const lay = rowLayOf(row, size, ground);
  const sloped = liesOnSlope(row.hold, ground.slopeDeg);
  const winter = winterGapOf(place, panel, design.year)(lay.riseM, row.turnDeg);
  return {
    ...{ design, row, others, allAt, lay, round, ground, scene, stopsAll, faultsOf: check },
    sloped,
    gapM: sloped ? row.gap.metres : Math.max(wayM, winter),
    stops: (each) => stopsAll(allAt(each)),
  };
}

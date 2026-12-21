import {
  type EdgeStripRule,
  isOwnSizesSource,
  roofNameOf,
  STEEL_RAIL_EVERY_M,
  type SteelPick,
  type SteelStepEvent,
  type StructureFoot,
  type StudioDocument,
} from '@raylinea/domain';
import { ROOF_RAIL_BARS, type SteelMade } from '@raylinea/domain/studio-kernel';
import { steelLengthIn } from './steel-length-typing';
import { steelRowAt } from './steel-number-of';
import { steelPickOfBar } from './steel-pick';
import type { SteelRailsView } from './steel-rails-view';
import type { SteelLengthView } from './steel-sizes-view';

/** A support spacing's slider, in metres: the usual stretch; the box takes all a reader does. */
const SLIDE = { min: 0.4, max: 2 } as const;

/** A support spacing as the sheet holds it. */
const lengthOf = (metres: number, hand: boolean): SteelLengthView =>
  steelLengthIn(metres, hand, STEEL_RAIL_EVERY_M, SLIDE);

/** The supports sheet of the picked rail; `null` while it is not open or the rail is no more. */
export function steelRailsOf(
  document: StudioDocument | null,
  made: SteelMade | null,
  foot: StructureFoot | null,
  rule: EdgeStripRule | null,
): SteelRailsView | null {
  if (foot?.kind !== 'rails' || foot.pick.part !== 'bar' || !ROOF_RAIL_BARS.has(foot.pick.kind))
    return null;
  const table = foot.pick.row;
  const at = steelRowAt(document, made, table);
  const rail = at?.frame.rail ?? null;
  if (document === null || at === null || rail === null) return null;
  const row = document.panels?.rows.find((one) => one.id === at.own.row);
  const index = document.roofs.findIndex((roof) => roof.id === row?.on);
  const source = at.frame.limits.source;
  return {
    frame: at.frame.id,
    roof: index < 0 ? null : roofNameOf(document, index),
    row: table + 1,
    middle: lengthOf(rail.everyM.metres, rail.everyM.setBy === 'person'),
    edges:
      rail.edgeM === null
        ? lengthOf(rail.everyM.metres, false)
        : lengthOf(rail.edgeM.metres, rail.edgeM.setBy === 'person'),
    same: rail.edgeM === null,
    strip: rule === null ? null : { source: rule.source },
    source: isOwnSizesSource(source) ? null : source,
  };
}

/**
 * The first rail on the roof of row `table`, as a finger would pick it; `null` for a row of any other
 * frame. A row on the roof's rails has no legs: its sheet is its rails' supports (`R14`), never a
 * legs' row.
 */
export function steelRailPickOf(made: SteelMade | null, table: number): SteelPick | null {
  const range = made?.rows[table]?.bars;
  if (made === null || range === undefined) return null;
  for (let bar = range[0]; bar < range[1]; bar++)
    if (ROOF_RAIL_BARS.has(made.bars.kind[bar] as number)) return steelPickOfBar(made, bar);
  return null;
}

/**
 * What opening row `table` opens: its numbers, or for a row on the roof's rails, which has no legs, its
 * rails' supports (`R14`). Opened from All steel, either comes back to it.
 */
export function rowOpened(
  made: SteelMade | null,
  table: number,
  fromList: boolean,
): SteelStepEvent {
  const from = fromList ? 'rows' : null;
  const rail = steelRailPickOf(made, table);
  return rail === null
    ? { type: 'open_row', row: table, from }
    : { type: 'open_rails', pick: rail, from };
}

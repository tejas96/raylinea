import {
  type EdgeStripRule,
  isOwnSizesSource,
  roofNameOf,
  STEEL_RAIL_EVERY_M,
  type StructureFoot,
  type StudioDocument,
} from '@raylinea/domain';
import { ROOF_RAIL_BARS, type SteelMade } from '@raylinea/domain/studio-kernel';
import { steelLengthIn } from './steel-length-typing';
import { steelRowAt } from './steel-number-of';
import type { SteelRailsView } from './steel-rails-view';
import type { SteelLengthView } from './steel-sizes-view';

/** A support spacing's slider, in metres: the usual stretch; the box takes all a reader does. */
const SLIDE = { min: 0.4, max: 2 } as const;
/** The shortest slider, in metres. */
const SLIDE_LEAST_M = 0.05;

/** A support spacing as the sheet holds it. */
const lengthOf = (metres: number, hand: boolean): SteelLengthView =>
  steelLengthIn(metres, hand, STEEL_RAIL_EVERY_M, SLIDE);

/** The spacing near the edges: its slider and its box end at the middle's own. */
function edgesOf(metres: number, hand: boolean, middleM: number): SteelLengthView {
  const { min } = STEEL_RAIL_EVERY_M;
  const max = Math.max(middleM, min + SLIDE_LEAST_M);
  const usual = { min: Math.min(SLIDE.min, max - SLIDE_LEAST_M), max: Math.min(SLIDE.max, max) };
  return steelLengthIn(metres, hand, { min, max }, usual);
}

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
  const middleM = rail.everyM.metres;
  // The maker reads the edges' own spacing only up to the middle's: a wider one is never built.
  const edge = rail.edgeM !== null && rail.edgeM.metres <= middleM ? rail.edgeM : null;
  return {
    frame: at.frame.id,
    roof: index < 0 ? null : roofNameOf(document, index),
    row: table + 1,
    middle: lengthOf(middleM, rail.everyM.setBy === 'person'),
    edges: edgesOf(edge?.metres ?? middleM, edge?.setBy === 'person', middleM),
    same: edge === null,
    closer: edge !== null && edge.metres < middleM,
    strip: rule === null ? null : { source: rule.source },
    source: isOwnSizesSource(source) ? null : source,
  };
}

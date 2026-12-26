import { MM_PER_M } from '../format/measurement';
import type { SteelFault } from './steel-faults-kinds';
import { FOOT_REACHES, type FootReach, footDrills, footReachOf } from './steel-floor-asks';
import {
  footAt,
  placeKeyOf,
  pointOf,
  type SteelMade,
  type SteelRowMade,
  spotFootKey,
  spotKindOf,
} from './steel-maker';
import {
  type SteelMakerSite,
  type SteelRoofSite,
  type SteelRowAsk,
  toRing,
} from './steel-maker-input';
import { anchorMostMmOf, slabCabledOn } from './steel-maker-leg-foot';

/**
 * Where the checker finds a foot against its slab: drilled into one with cables
 * or hollows; a bolted foot's anchors or a tied block's bars reaching past the pack's share of the slab's
 * thickness a person gave, or anchors nearer the slab's edge than their edge distance. Its own reading of the parts the
 * maker made, by the maker's one rule for each figure (`anchorMostMmOf`, `toRing`), so its marks and the
 * maker's notes never differ.
 */

/** A table's bolted feet, by their place (`placeKeyOf`), and how deep its anchors and its bars go into the slab, mm. */
function intoSlabOf(made: SteelMade, row: SteelRowMade) {
  const { spots } = made;
  const bolted = new Set<string>();
  const deepest: Record<FootReach, number> = { anchors: 0, bars: 0 };
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    if (spotKindOf(spots.kind[i] as number) !== 'plate') continue;
    const foot = footAt(made, spotFootKey(spots, i));
    if (foot === undefined) continue;
    const reach = footReachOf(foot);
    if (reach !== null) deepest[reach.of] = Math.max(deepest[reach.of], reach.mm);
    if (foot.kind === 'bolt') bolted.add(placeKeyOf(spots, i));
  }
  return { bolted, deepest };
}

/** A bolted foot's place, and how near its nearest anchor stands to the roof's outline, mm. */
interface EdgeNear {
  readonly line: number;
  readonly end: number;
  readonly mm: number;
}

/**
 * The nearest anchor of each bolted foot to the roof's outline, where nearer than `leastMm`, by its
 * line and end: a fault names no side of a tent, so the two feet of one place are said once, the nearer.
 */
function nearEdge(
  made: SteelMade,
  row: SteelRowMade,
  bolted: ReadonlySet<string>,
  { ring, leastMm }: { readonly ring: SteelRoofSite['ring']; readonly leastMm: number },
): Map<string, EdgeNear> {
  const { spots } = made;
  const near = new Map<string, EdgeNear>();
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    if (spotKindOf(spots.kind[i] as number) !== 'anchor' || !bolted.has(placeKeyOf(spots, i)))
      continue;
    const [e, n] = pointOf(spots.at, i);
    const mm = toRing(ring, e, n) * MM_PER_M;
    const [line, end] = [spots.line[i] as number, spots.end[i] as number];
    const key = `${line}|${end}`;
    if (mm < leastMm && mm < (near.get(key)?.mm ?? Infinity)) near.set(key, { line, end, mm });
  }
  return near;
}

/** A table's feet that go into its slab: under a leg, and the hanger bolts of a sloped slab's rails. */
function drilledOf(made: SteelMade, row: SteelRowMade) {
  const { spots } = made;
  const drilled = { legs: 0, hangers: 0 };
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    const kind = spotKindOf(spots.kind[i] as number);
    if (kind === 'hanger') drilled.hangers += 1;
    else if (kind === 'plate' && footDrills(footAt(made, spotFootKey(spots, i))?.kind))
      drilled.legs += 1;
  }
  return drilled;
}

/** A table's feet against its slab: drilled where cables or hollows are, too deep, or near its edge. */
export function anchorFaults(
  made: SteelMade,
  site: SteelMakerSite,
  row: SteelRowMade,
  ask: SteelRowAsk,
  out: SteelFault[],
) {
  const roof = site.roofs[ask.roof];
  if (roof === undefined) return;
  if (slabCabledOn(roof)) {
    const { legs, hangers } = drilledOf(made, row);
    const feet = legs + hangers;
    if (feet > 0) out.push({ kind: 'slab_has', row: row.index, feet, cast: hangers === 0 });
  }
  const { bolted, deepest } = intoSlabOf(made, row);
  const mostMm = anchorMostMmOf(roof, site.slabDepthShare);
  if (mostMm !== null)
    for (const of of FOOT_REACHES)
      if (deepest[of] > mostMm)
        out.push({ kind: 'anchor_deep', row: row.index, of, mm: deepest[of], mostMm });
  const leastMm = site.fixingSizes.anchorEdgeMm;
  const near = nearEdge(made, row, bolted, { ring: roof.ring, leastMm });
  for (const { line, end, mm } of near.values())
    out.push({ kind: 'anchor_edge', row: row.index, line, end, mm: Math.round(mm), leastMm });
}

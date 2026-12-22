import type { RoofMaterial } from './roof-material';
import type { SteelNote } from './steel-maker';
import type { SteelMakerSite, SteelRoofSite, SteelRowAsk } from './steel-maker-input';
import type { RoofFoot } from './steel-maker-roof-run';
import type { RoofSide } from './steel-maker-roof-site';
import { ASK_MAKER_DEG, MEMBRANE_RAILS_DEG } from './steel-ready-lying';
import type { RoofNone } from './steel-said';

/**
 * What each sloped roof's material says of a row's rails on it (`T-M05-005`): each material's own
 * foot; where it says no, why; where it says ask, the fact a person gives before steel is drawn; and
 * what it says beside the steel.
 */

/** Each material's own foot under a rail; a material with none holds no rail. */
export const FEET: Partial<Record<RoofMaterial, RoofFoot>> = {
  // Hanger bolt M12 in resin, into the concrete (under the tile).
  rcc: { spot: 'hanger', grid: null, screws: 0, fixing: 'screw' },
  tiles_on_rcc: { spot: 'hanger', grid: null, screws: 0, fixing: 'screw' },
  // Through the crown, into a solid board.
  country_tile: { spot: 'hanger', grid: null, screws: 0, fixing: 'screw' },
  // A foot on each purlin; its fixing follows the purlin's kind (`steel-maker-roof.ts`).
  trapezoidal_sheet: { spot: 'roof_foot', grid: 'purlins', screws: 0, fixing: 'screw' },
  corrugated_gi: { spot: 'hanger', grid: 'purlins', screws: 0, fixing: 'screw' },
  puf_panel: { spot: 'hanger', grid: 'purlins', screws: 0, fixing: 'screw' },
  fibre_cement: { spot: 'hanger', grid: 'purlins', screws: 0, fixing: 'screw' },
  // No hole: a clamp on the seam.
  standing_seam: { spot: 'seam_clamp', grid: 'seams', screws: 0, fixing: 'screw' },
  // A hook to the rafter, two coach screws in it, never the batten.
  stone_coated_metal_tile: { spot: 'hook', grid: 'rafters', screws: 2, fixing: 'coach_screw' },
  clay_tile: { spot: 'hook', grid: 'rafters', screws: 2, fixing: 'coach_screw' },
  concrete_tile: { spot: 'hook', grid: 'rafters', screws: 2, fixing: 'coach_screw' },
  slate: { spot: 'hook', grid: 'rafters', screws: 2, fixing: 'coach_screw' },
  // A flashed foot, a coach (lag) screw in the rafter.
  wood_shake: { spot: 'flashing', grid: 'rafters', screws: 1, fixing: 'coach_screw' },
  asphalt_shingle: { spot: 'flashing', grid: 'rafters', screws: 1, fixing: 'coach_screw' },
  // Past 5° of slope: rails on posts, each one sealed by a roofer.
  membrane: { spot: 'roof_foot', grid: null, screws: 0, fixing: 'screw' },
};

/** The metal sheets a short rail is screwed into, across two of its crests. */
export const SHEETS: ReadonlySet<RoofMaterial> = new Set(['trapezoidal_sheet', 'corrugated_gi']);
/** Hanger bolts set in a slab: its thickness is asked first, and a bolt reaches at most its share. */
const IN_SLAB: ReadonlySet<RoofMaterial> = new Set(['rcc', 'tiles_on_rcc']);

/** Why a material holds no rail. */
function noneOf(material: RoofMaterial): RoofNone {
  if (material === 'ac_sheet') return 'asbestos';
  if (material === 'other') return 'what_like';
  if (material === 'glass' || material === 'skylight_polycarbonate' || material === 'thatch')
    return 'no_panels';
  return 'not_here';
}

/** The slope of the roof under a row, in degrees. */
export function slopeOf(ask: SteelRowAsk): number {
  const deck = ask.sides[0]?.table.deck;
  return deck === undefined ? 0 : (Math.atan(Math.hypot(deck.b, deck.c)) * 180) / Math.PI;
}

/** Where short rails may stand: across a trapezoidal sheet's ribs, and on a curved sheet roof. */
const shortRailsOn = (roof: SteelRoofSite) =>
  roof.material === 'trapezoidal_sheet' || (roof.shape === 'curved' && SHEETS.has(roof.material));

/**
 * Where the roof table says no: no foot on its material, no rail size, a vault with no sheet, short
 * rails on a roof that takes none, a membrane too flat for posts.
 */
function railNo(ask: SteelRowAsk, roof: SteelRoofSite, shortOnly: boolean): SteelNote | null {
  const { material } = roof;
  const no = (why: RoofNone): SteelNote => ({ kind: 'no_frame', why, material });
  if (FEET[material] === undefined) return no(noneOf(material));
  if (ask.frame.parts.rail === null) return { kind: 'no_size', part: 'rail' };
  if (roof.shape === 'curved' && !SHEETS.has(material))
    return { kind: 'engineer', why: material === 'rcc' ? 'vault' : 'curved' };
  if (shortOnly && !shortRailsOn(roof)) return no('not_here');
  if (material === 'membrane' && slopeOf(ask) <= MEMBRANE_RAILS_DEG) return no('too_flat');
  return null;
}

/**
 * Where the roof table says ask: no asbestos proved, a solid board under a country tile, the slab's
 * and the tile's thickness under a hanger bolt, the sheet's under a short rail.
 */
function railAsks(
  site: SteelMakerSite,
  roof: SteelRoofSite,
  side: RoofSide,
  shortOnly: boolean,
): SteelNote | null {
  const { material } = roof;
  const floor = side.floor;
  if (material === 'fibre_cement' && roof.floors.every((one) => one.asbestos !== 'no'))
    return { kind: 'asks', fact: 'asbestos' };
  if (material === 'country_tile' && floor?.solidBoard !== 'yes')
    return floor?.solidBoard === 'no'
      ? { kind: 'no_frame', why: 'no_board', material }
      : { kind: 'asks', fact: 'solid_board' };
  if (IN_SLAB.has(material) && floor?.slabMm === undefined)
    return { kind: 'asks', fact: 'slab_mm' };
  if (material === 'tiles_on_rcc' && floor?.tileMm === undefined)
    return { kind: 'asks', fact: 'tile_mm' };
  if (!shortOnly || !SHEETS.has(material)) return null;
  const sheet = floor?.sheetMm?.value;
  if (sheet === undefined) return { kind: 'asks', fact: 'sheet_mm' };
  return sheet < site.sheetRail.sheetLeastMm
    ? { kind: 'no_frame', why: 'sheet_thin', material }
    : null;
}

/** Why a row gets no rails on its roof yet, as the roof table says; `null` where they may be laid. */
export const railWaits = (
  site: SteelMakerSite,
  ask: SteelRowAsk,
  roof: SteelRoofSite,
  side: RoofSide,
  shortOnly: boolean,
): SteelNote | null => railNo(ask, roof, shortOnly) ?? railAsks(site, roof, side, shortOnly);

/** What the roof table says beside the steel: a roofer seals each post, a bolt too deep, a side too steep. */
export function railSays(
  site: SteelMakerSite,
  ask: SteelRowAsk,
  roof: SteelRoofSite,
  side: RoofSide,
): SteelNote[] {
  const notes: SteelNote[] = [];
  if (roof.material === 'membrane') notes.push({ kind: 'roofer' });
  const slab = side.floor?.slabMm?.value;
  if (IN_SLAB.has(roof.material) && slab !== undefined) {
    const mostMm = site.slabDepthShare * slab;
    const mm = ask.frame.foot.anchorMm;
    if (mm > mostMm + 1e-6) notes.push({ kind: 'bolt_deep', mm, mostMm });
  }
  if (roof.shape === 'any' && slopeOf(ask) > ASK_MAKER_DEG)
    notes.push({ kind: 'asks', fact: 'rail_maker' });
  if (roof.shape === 'curved') notes.push({ kind: 'engineer', why: 'curved' });
  return notes;
}

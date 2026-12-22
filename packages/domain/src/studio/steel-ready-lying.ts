import type { RoofMaterial } from './roof-material';
import {
  firstAsk,
  noClampRange,
  offer,
  panelOf,
  type ReadyOffer,
  type ReadyWord,
  type RoofFrame,
  type Seen,
} from './steel-ready-words';
import { RAILLESS_START } from './steel-roof-frames';

/**
 * The frames a row lying on its roof is offered (`T-M05-005`), by the roof's material: rails on
 * its own feet — two layers over a sheet's purlins, hooks to rafters, seam clamps, flashed feet,
 * hanger bolts — short rails across two ribs, rail-less brackets on the ribs, an in-roof kit. A curved
 * roof takes short rails only. Each waits on the first fact its feet need, and says what MNRE's rules
 * and the roof itself bring.
 */

/** A rail-less bracket takes ribs up to this wide, a sheet this thick: its frame's own start. */
const RIB_MOST_MM = RAILLESS_START.ribMostMm.value;
const SHEET_LEAST_MM = RAILLESS_START.sheetLeastMm.value;
/** A membrane takes rails on posts past this slope. */
export const MEMBRANE_RAILS_DEG = 5;
/** A side steeper than this asks the rail maker. */
export const ASK_MAKER_DEG = 60;

const lie = (ready: RoofFrame, more: Parameters<typeof offer>[2] = {}) =>
  offer(ready, 'flat_on', more);
const subsidy = (seen: Seen): ReadyWord[] => (seen.facts.subsidy ? ['not_on_purlins'] : []);
const steep = (seen: Seen): ReadyWord[] =>
  seen.slopeDeg > ASK_MAKER_DEG ? ['ask_rail_maker'] : [];

/** Rail-less: by the sheet's ribs and the panels' clamp range; the panels turned where they clamp on long sides. */
function railless(seen: Seen): ReadyOffer {
  const { floor } = seen;
  const seam = seen.material === 'standing_seam';
  const wide = floor?.ribWideMm?.value;
  const sheet = floor?.sheetMm?.value;
  if (!seam && wide !== undefined && wide > RIB_MOST_MM)
    return lie('railless', { off: 'rib_wide' });
  if (!seam && sheet !== undefined && sheet < SHEET_LEAST_MM)
    return lie('railless', { off: 'sheet_thin' });
  const upright = seen.rows.some(
    (row) => row.way === 'upright' && panelOf(seen, row)?.clampShortSide !== true,
  );
  return lie('railless', {
    ask: firstAsk([
      [seam ? 'seams' : 'ribs', floor?.ribM === undefined],
      ['rib_wide', !seam && wide === undefined],
      ['sheet_mm', !seam && sheet === undefined],
      ['clamp_range', noClampRange(seen)],
    ]),
    says: [...(upright ? (['turn_panels'] as const) : []), ...subsidy(seen)],
  });
}

/** Whether every row's panel fits the kit's sizes. */
function fitsKit(seen: Seen, panelMm: { long: readonly number[]; short: readonly number[] }) {
  const within = (mm: number, [lo, hi]: readonly number[]) =>
    mm >= (lo ?? 0) && mm <= (hi ?? Number.POSITIVE_INFINITY);
  return seen.rows.every((row) => {
    const spec = panelOf(seen, row);
    if (spec?.lengthMm == null || spec.widthMm == null) return true;
    const long = Math.max(spec.lengthMm, spec.widthMm);
    const short = Math.min(spec.lengthMm, spec.widthMm);
    return within(long, panelMm.long) && within(short, panelMm.short);
  });
}

/** An in-roof kit, by the company's typed kit, the slope and the panels' size. */
function inRoof(seen: Seen): ReadyOffer {
  const kit = seen.facts.makers.inRoof;
  const says: ReadyWord[] = [
    'no_frame_roof',
    'solar_tiles_later',
    'cover_by_others',
    'runs_hotter',
  ];
  if (seen.facts.subsidy) says.push('subsidy_no');
  if (kit === null) return lie('in_roof', { ask: 'maker', says });
  if (seen.slopeDeg < kit.leastDeg.value) return lie('in_roof', { off: 'too_flat' });
  return fitsKit(seen, kit.panelMm)
    ? lie('in_roof', { says })
    : lie('in_roof', { off: 'kit_size' });
}

/**
 * Short rails across two high ribs, on a sheet thick enough — on a flat sheet roof and on a curved
 * one alike. The sheet is asked first: none is laid before its thickness is known, while ribs not
 * known only leave each rail to slide to a crest.
 */
function shortRail(seen: Seen, says: readonly ReadyWord[]): ReadyOffer {
  const { floor } = seen;
  const sheet = floor?.sheetMm?.value;
  if (sheet !== undefined && sheet < SHEET_LEAST_MM)
    return lie('short_rail', { off: 'sheet_thin' });
  return lie('short_rail', {
    ask: firstAsk([
      ['sheet_mm', sheet === undefined],
      ['ribs', floor?.ribM === undefined],
    ]),
    says,
  });
}

/** Two layers of rails on a sheet's purlins: "Tap one line of screws" first. */
function onPurlins(seen: Seen): ReadyOffer {
  const { floor, material } = seen;
  return lie('long_rail', {
    ask: firstAsk([
      ['asbestos', material === 'fibre_cement' && floor?.asbestos !== 'no'],
      ['purlins', floor?.lowBars === undefined],
      ['purlin_kind', material === 'trapezoidal_sheet' && floor?.purlin === undefined],
      ['ribs', material === 'trapezoidal_sheet' && floor?.ribM === undefined],
      ['maker_letter', material === 'puf_panel'],
    ]),
    says: steep(seen),
  });
}

/** Hooks or flashed feet on the rafters, with the tile's own words. */
function onRafters(ready: 'hook' | 'flashed', word: ReadyWord | null) {
  return (seen: Seen): ReadyOffer =>
    lie(ready, {
      ask: seen.floor?.rafters === undefined ? 'rafters' : null,
      says: [...(word === null ? [] : [word]), ...steep(seen)],
    });
}

/**
 * Hanger bolts into a sloped slab, under its tiles or bare: one layer of rails, anywhere. The slab's
 * thickness is asked first — a bolt reaches at most its share of it — then the tiles' over it.
 */
const hangers = (seen: Seen): ReadyOffer =>
  lie('long_rail', {
    ask: firstAsk([
      ['slab_mm', seen.floor?.slabMm === undefined],
      ['tile_mm', seen.material === 'tiles_on_rcc' && seen.floor?.tileMm === undefined],
    ]),
    says: steep(seen),
  });

/** The frames of each material that holds a row lying on it. */
const LYING: Partial<Record<RoofMaterial, (seen: Seen) => readonly ReadyOffer[]>> = {
  trapezoidal_sheet: (seen) => [onPurlins(seen), shortRail(seen, subsidy(seen)), railless(seen)],
  corrugated_gi: (seen) => [onPurlins(seen), railless(seen)],
  puf_panel: (seen) => [onPurlins(seen)],
  fibre_cement: (seen) => [onPurlins(seen)],
  standing_seam: (seen) => [
    lie('clamp', {
      ask: seen.floor?.ribM === undefined ? 'seams' : null,
      says: [...subsidy(seen), ...steep(seen)],
    }),
    railless(seen),
  ],
  stone_coated_metal_tile: (seen) => [onRafters('hook', null)(seen), inRoof(seen)],
  clay_tile: (seen) => [onRafters('hook', 'spare_tiles')(seen), inRoof(seen)],
  concrete_tile: (seen) => [onRafters('hook', null)(seen), inRoof(seen)],
  slate: (seen) => [onRafters('hook', 'slate_roofer')(seen), inRoof(seen)],
  asphalt_shingle: (seen) => [onRafters('flashed', null)(seen), inRoof(seen)],
  wood_shake: (seen) => [onRafters('flashed', 'old_shake')(seen)],
  country_tile: () => [lie('long_rail', { ask: 'solid_board', says: ['no_hook_fits'] })],
  rcc: (seen) => [hangers(seen)],
  tiles_on_rcc: (seen) => [hangers(seen)],
  membrane: (seen) => [
    seen.slopeDeg > MEMBRANE_RAILS_DEG
      ? lie('long_rail', { says: ['sealed_by_roofer'] })
      : lie('long_rail', { off: 'too_flat' }),
  ],
};

/** The frames of a row that lies on its roof; a curved roof takes short rails only. */
export function lyingOffers(seen: Seen, curved: boolean): readonly ReadyOffer[] {
  if (curved) return [shortRail(seen, ['engineer_draws'])];
  return LYING[seen.material]?.(seen) ?? [];
}

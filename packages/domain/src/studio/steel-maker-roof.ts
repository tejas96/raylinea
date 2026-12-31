import { BAR_PAST_M } from './frame-ends';
import type { RoofMaterial } from './roof-material';
import { panelsInZones } from './roof-zones';
import { dot3, placeOn, type SteelNote, type SteelPieces, UP } from './steel-maker';
import { cableSteel } from './steel-maker-cable';
import { clampOn } from './steel-maker-fasten';
import { NOTHING, type TableMade } from './steel-maker-frame';
import { boltFor, pieceLeastOf } from './steel-maker-hand';
import {
  isSideways,
  type P2,
  pitchOf,
  type SteelBand,
  type SteelMakerSite,
  type SteelRoofSite,
  type SteelRowAsk,
  tierLowOf,
} from './steel-maker-input';
import { inRoofSteel } from './steel-maker-inroof';
import { longRunOf } from './steel-maker-long-run';
import { roomOf } from './steel-maker-near';
import { raillessSteel } from './steel-maker-railless';
import type { RoofPlans } from './steel-maker-roof-plans';
import {
  oneLayerAlong,
  oneLayerUp,
  type RailsLaid,
  twoLayersAcross,
  twoLayersOnPurlins,
} from './steel-maker-roof-rails';
import type { RoofFoot, RoofRun } from './steel-maker-roof-run';
import { shortRails } from './steel-maker-roof-short';
import {
  gridOf,
  onRoof,
  type RoofSide,
  ribsAsked,
  ribsOf,
  roofSideOf,
} from './steel-maker-roof-site';
import { FEET, railSays, railWaits, SHEETS } from './steel-maker-roof-waits';
import { barMostOf, runsOf } from './steel-maker-run';

/**
 * A row that lies on a sloped roof: its frame by the roof's own feet — rails on hooks to
 * the rafters, on hanger bolts, on seam clamps, on flashed feet, two layers over a sheet's purlins,
 * short rails across two ribs — or one of the four more frames: rail-less brackets on the ribs, a cable
 * frame, an in-roof kit. Where the roof table says no, nothing is drawn and the row says why; where it
 * says ask, nothing is drawn until a person answers. No bar crosses a ridge, a valley or a hip: each
 * side is made by itself. Curved roofs get short rails only, so no bar is bent.
 */

/**
 * A foot on a cold-formed purlin up to 3 mm takes self-drilling screws, on a thicker one, an angle or a
 * channel a J-hook bolt round its flange, on wood a coach screw: how many each foot takes is ours,
 * confirm.
 */
const PURLIN_FIXINGS = {
  cold: { fixing: 'purlin_screw', screws: 2 },
  angle: { fixing: 'j_hook', screws: 1 },
  channel: { fixing: 'j_hook', screws: 1 },
  wood: { fixing: 'coach_screw', screws: 1 },
} as const;
/** A self-drilling screw drills cold-formed steel up to this thick, mm. */
const SELF_DRILL_MOST_MM = 3;

const none = (notes: SteelNote[]): TableMade => ({ ...NOTHING, notes });
const said = (notes: SteelNote[], note: SteelNote) => {
  if (!notes.some((one) => JSON.stringify(one) === JSON.stringify(note))) notes.push(note);
};

/** A mansard's or a gambrel's steep part: a side with an eave and a break above it. */
function steepShort(roof: SteelRoofSite, ask: SteelRowAsk, band: SteelBand): number | null {
  const face = ask.face;
  if (face === null || (roof.shape !== 'mansard' && roof.shape !== 'gambrel')) return null;
  if (!face.edges.includes('eave') || !face.edges.includes('break')) return null;
  const ups = face.corners.map((c) => c.up);
  const rise = Math.max(...ups) - Math.min(...ups);
  const side = ask.sides[0];
  const slope = side === undefined ? 1 : Math.max(1e-6, Math.abs(dot3(side.table.u, UP)));
  const real = rise / slope;
  const need = Math.min(band.size.alongM, band.size.upM) + 2 * BAR_PAST_M;
  return real < need ? real : null;
}

/** The grid a material's feet stand on, where a person gave it; what it waits on goes into `notes`. */
function gridFor(foot: RoofFoot, side: RoofSide, notes: SteelNote[]) {
  const floor = side.floor;
  const asked = (fact: 'rafters' | 'ribs' | 'rib_at' | 'purlins') =>
    said(notes, { kind: 'asks', fact });
  if (foot.grid === 'rafters') {
    const grid = gridOf(floor?.rafters);
    if (grid === null) asked('rafters');
    return grid;
  }
  if (foot.grid === 'seams') {
    const wait = ribsAsked(side);
    if (wait !== null) asked(wait);
    return ribsOf(side);
  }
  if (foot.grid === 'purlins') {
    const grid = gridOf(floor?.lowBars);
    if (grid === null) asked('purlins');
    return grid;
  }
  return null;
}

/** A foot on a sheet's purlin takes the fixing of the purlin's kind; not known, none is counted. */
function footOn(material: RoofMaterial, foot: RoofFoot, side: RoofSide, notes: SteelNote[]) {
  if (material !== 'trapezoidal_sheet') return foot;
  const purlin = side.floor?.purlin;
  if (purlin === undefined) {
    said(notes, { kind: 'asks', fact: 'purlin_kind' });
    return foot;
  }
  const thick = purlin.kind === 'cold' && (purlin.mm?.value ?? 0) > SELF_DRILL_MOST_MM;
  return { ...foot, ...(thick ? PURLIN_FIXINGS.channel : PURLIN_FIXINGS[purlin.kind]) };
}

/** The quads of a band's panels seen from above, for the edge strip. */
function bandQuads(run: Pick<RoofRun, 'table'>, band: SteelBand): P2[][] {
  const quads: P2[][] = [];
  for (const cell of band.filled) {
    const [k, p] = [Math.floor(cell / band.across), cell % band.across];
    const x = band.x + p * pitchOf(band);
    const s = tierLowOf(band, k);
    quads.push(
      [
        [x, s],
        [x + band.size.alongM, s],
        [x + band.size.alongM, s + band.size.upM],
        [x, s + band.size.upM],
      ].map(([a, b]): P2 => {
        const q = placeOn(run.table, a as number, b as number, 0);
        return [q[0], q[1]];
      }),
    );
  }
  return quads;
}

/** How many of a table's panels stand in the edge strip, seen from above: one note for the table. */
function stripNote(base: RunBase, bands: readonly SteelBand[]): SteelNote | null {
  const { zones } = base.side;
  if (zones === null) return null;
  const panels = bands.reduce((sum, band) => sum + panelsInZones(zones, bandQuads(base, band)), 0);
  return { kind: 'edge_strip', widthM: zones.widthM, panels };
}

/** The rails of one stretch of a table, in the layout its panels and its roof's feet ask. */
function railsOf(run: RoofRun, shortOnly: boolean, curved: boolean): RailsLaid {
  if (shortOnly) {
    shortRails(run, curved);
    return 'apart';
  }
  const sideways = isSideways(run.band);
  if (run.foot.grid === 'purlins') return sideways ? oneLayerUp(run) : twoLayersOnPurlins(run);
  if (run.foot.grid === null) return sideways ? oneLayerUp(run) : oneLayerAlong(run);
  return sideways ? twoLayersAcross(run) : oneLayerAlong(run);
}

/**
 * Two earth points a stretch of rails, at its first and its last panel on the roof, the one after the other:
 * the rails carry the earth.
 */
function earths(pieces: SteelPieces, ask: SteelRowAsk, band: SteelBand, x0: number, x1: number) {
  const side = ask.sides[0];
  if (side === undefined) return;
  for (const x of [x0, x1]) pieces.spot('earth', onRoof(side.table, ask.lowM, x, band.s), UP, UP);
}

/** The rail maker's spacing of a frame: its own, else the rule's hook or rail-foot spacing. */
function spacingOf(ask: SteelRowAsk, foot: RoofFoot) {
  const { frame } = ask;
  const start = foot.grid === 'rafters' ? frame.rules.hookM : frame.rules.railFootM;
  return { every: frame.rail?.everyM.metres ?? start, edge: frame.rail?.edgeM?.metres ?? null };
}

type RunBase = Omit<RoofRun, 'band' | 'x0' | 'x1' | 'room'>;

/** What every stretch of a row's rails reads: the roof's foot and grids, the spacing, the bar, the bolts. */
function runBase(
  pieces: SteelPieces,
  site: SteelMakerSite,
  ask: SteelRowAsk,
  roof: SteelRoofSite,
  how: { readonly side: RoofSide; readonly shortOnly: boolean; readonly notes: SteelNote[] },
): RunBase | null {
  const own = FEET[roof.material];
  const rail = ask.frame.parts.rail;
  const table = ask.sides[0]?.table;
  if (own === undefined || rail === null || table === undefined) return null;
  const { side, shortOnly, notes } = how;
  const { frame, hand } = ask;
  const face = ask.face && {
    ring: ask.face.corners.map((c): P2 => [c.east, c.north]),
    edges: ask.face.edges,
  };
  // Short rails and feet on a sheet stand on its crests: until a rib is known, nothing snaps to one.
  const onRibs = shortOnly || SHEETS.has(roof.material);
  const ribWait = onRibs ? ribsAsked(side) : null;
  if (ribWait !== null) said(notes, { kind: 'asks', fact: ribWait });
  const bolt = (joint: 'bar_join' | 'rafter_purlin') => pieces.boltKey(boltFor(frame, hand, joint));
  const clamp = clampOn(pieces, ask, { frame: null, pastMm: site.fixingSizes.clampPastMm });
  return {
    pieces,
    ask,
    table,
    side,
    rail,
    spacing: spacingOf(ask, own),
    footM: frame.rules.railFootM,
    barM: barMostOf(site, ask),
    least: pieceLeastOf(frame),
    bolts: { clamp, join: bolt('bar_join'), cleat: bolt('rafter_purlin') },
    foot: shortOnly ? own : footOn(roof.material, own, side, notes),
    grid: shortOnly ? null : gridFor(own, side, notes),
    ribs: ribsOf(side),
    clampSlackM: site.clampSlackM,
    clampPastMm: site.fixingSizes.clampPastMm,
    sheetRail: site.sheetRail,
    face,
    notes,
  };
}

/** One band's rails, stretch by stretch; a mansard's or gambrel's steep part too short gets none. */
function bandRails(base: RunBase, roof: SteelRoofSite, band: SteelBand, shortOnly: boolean) {
  const steep = steepShort(roof, base.ask, band);
  if (steep !== null) {
    base.notes.push({ kind: 'steep_short', m: steep });
    return false;
  }
  for (const one of runsOf([band])) {
    const pastMm = base.clampPastMm;
    const clamp = clampOn(base.pieces, base.ask, { frame: band, pastMm });
    const run: RoofRun = {
      ...{ ...base, bolts: { ...base.bolts, clamp }, band, x0: one.x0, x1: one.x1 },
      room: roomOf([band], one),
    };
    const laid = railsOf(run, shortOnly, roof.shape === 'curved');
    if (laid === null) continue;
    earths(base.pieces, base.ask, band, one.x0, one.x1);
    // Only a bar as long as the row grows as long as the row.
    const long = laid === 'along' ? longRunOf(base.ask.frame, band, one.x0, one.x1) : null;
    if (long !== null) base.notes.push(long);
  }
  return true;
}

/** The rails, short rails or roof feet of a row on a sloped roof. */
export function railSteel(
  pieces: SteelPieces,
  site: SteelMakerSite,
  ask: SteelRowAsk,
  roof: SteelRoofSite,
): TableMade {
  const side = roofSideOf(roof, ask, site.edgeStrip);
  const shortOnly = roof.shape === 'curved' || ask.frame.ready === 'short_rail';
  const waits = railWaits(site, ask, roof, side, shortOnly);
  if (waits !== null) return none([waits]);
  const notes = railSays(site, ask, roof, side);
  const base = runBase(pieces, site, ask, roof, { side, shortOnly, notes });
  if (base === null) return none(notes);
  const laid = (ask.sides[0]?.bands ?? []).filter((band) => bandRails(base, roof, band, shortOnly));
  const strip = stripNote(base, laid);
  if (strip !== null) notes.push(strip);
  for (let side = 1; side < ask.sides.length; side++) notes.push({ kind: 'side_off', side });
  return none(notes);
}

/** The frame of a row that lies on its roof, by the frame a person chose. */
export function roofSteel(
  pieces: SteelPieces,
  site: SteelMakerSite,
  ask: SteelRowAsk,
  plans: RoofPlans,
): TableMade {
  const roof = site.roofs[ask.roof];
  if (roof === undefined) return none([]);
  if (roof.shape === 'dome')
    return none([{ kind: 'no_frame', why: 'no_panels', material: roof.material }]);
  switch (ask.frame.ready) {
    case 'railless':
      return raillessSteel(pieces, site, ask, roof);
    case 'cable':
      return cableSteel(pieces, ask, roof, plans.cables);
    case 'in_roof':
      return inRoofSteel(pieces, ask, roof, plans.inRoof);
    default:
      return railSteel(pieces, site, ask, roof);
  }
}

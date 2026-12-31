import { MM_PER_M } from '../format/measurement';
import type { LegEnd, PartId, SteelFramePart, SteelSize } from './steel';
import { legEndsUp, legMiddlesOf, SIDEWAYS_IN_SHARE } from './steel-leg-places';
import { type SteelTable, sizeH } from './steel-maker';
import {
  carryOf,
  endShareMostOf,
  footClearOf,
  type PartPlace,
  pieceLeastOf,
  rowSpanOf,
  sizeFor,
  walkUnderFreeOf,
} from './steel-maker-hand';
import {
  askOnSide,
  bandDeepOf,
  isSideways,
  pitchOf,
  type SteelBand,
  type SteelMakerSite,
  type SteelRoofSite,
  type SteelRowAsk,
  type SteelSite,
  sideWideOf,
} from './steel-maker-input';
import { type ClampLine, purlinsOf, type RunBar } from './steel-maker-purlins';

// What the frame maker and the sloped roofs read of a run, from where it is worked out.
export { isSideways } from './steel-maker-input';
export { type ClampLine, purlinNotes, type RunBar } from './steel-maker-purlins';

/**
 * One run of a tilted frame: a stretch of a table's side with no empty column, where
 * its bars run whole, and the places up the tilt every part of it stands at. The frame maker reads it;
 * the legs, the braces and the bars each read only it.
 */

/** Bars pass the outer panels by this much. */
export const BAR_PAST_M = 0.05;
/** A tent's rafters stop this short of its top. */
const RIDGE_GAP_M = 0.02;

/** The sections of a row's frame, a hand's change for the whole row in. */
export interface FrameSizes {
  readonly leg: SteelSize;
  readonly rafter: SteelSize;
  readonly purlin: SteelSize;
  readonly brace: SteelSize;
}

/** A stretch of a table's side along it, and the bands it holds. */
export interface SideRun {
  readonly x0: number;
  readonly x1: number;
  readonly bands: readonly SteelBand[];
}

export interface FrameRun {
  readonly ask: SteelRowAsk;
  readonly side: number;
  readonly table: SteelTable;
  readonly roof: SteelRoofSite | undefined;
  /** The run along the table, from the first panel edge to the last. */
  readonly x0: number;
  readonly x1: number;
  readonly bands: readonly SteelBand[];
  readonly sizes: FrameSizes;
  readonly tall: boolean;
  /** One band of sideways panels: long bars on the legs, short rails up the tilt. */
  readonly sideways: boolean;
  readonly tent: boolean;
  /** The most a bay may span along the row. */
  readonly span: number;
  /** The most the end past the last leg may hang, as a share of `span`. */
  readonly endMost: number;
  /** The purlins up the table, or a sideways row's long bars: where each runs, its hand's id. */
  readonly bars: readonly RunBar[];
  readonly clamps: readonly ClampLine[];
  /** Where the rafter runs, and its legs stand: front, the middles, back (on a tent, its top). */
  readonly sR0: number;
  readonly sR1: number;
  readonly legsAt: readonly { readonly s: number; readonly end: LegEnd; readonly mid: number }[];
  /** The rafter's middle under the panels' back. */
  readonly hRaf: number;
  /** A foot's half-width and its clear gap. */
  readonly half: number;
  /** The longest piece a bar gives, and the shortest any bar is cut to. */
  readonly barM: number;
  readonly least: number;
  /** The free height a walk-under frame keeps under its steel (`walkUnderFreeOf`). */
  readonly free: number;
  /** A cap cast on a column stub near a foot. */
  readonly cap: SteelMakerSite['cap'];
  /** How the bolted joints are made, and the sections an inner sleeve is one of. */
  readonly joints: SteelMakerSite['joints'];
  readonly sections: SteelMakerSite['sections'];
  /** A bolted foot's anchors: the share of the slab they reach at most, and their edge distance, mm. */
  readonly anchorRule: { readonly depthShare: number; readonly edgeMm: number };
  /** A clamp's bolt reaches this far past the panel's frame height, mm. */
  readonly clampPastMm: number;
}

/** The columns of a band with a panel in any tier, as stretches along the table. */
function bandRuns(band: SteelBand): [number, number][] {
  const runs: [number, number][] = [];
  let from = -1;
  for (let p = 0; p <= band.across; p++) {
    let full = false;
    for (let k = 0; k < band.tiers && p < band.across; k++)
      full ||= band.filled.has(k * band.across + p);
    if (full && from < 0) from = p;
    if (!full && from >= 0) {
      runs.push([band.x + from * pitchOf(band), band.x + p * pitchOf(band) - band.gapM]);
      from = -1;
    }
  }
  return runs;
}

/** The runs of a side: the stretches of every band, joined where they meet. */
export function runsOf(
  bands: readonly SteelBand[],
): { x0: number; x1: number; bands: SteelBand[] }[] {
  const all = bands
    .flatMap((band) => bandRuns(band).map(([x0, x1]) => ({ x0, x1, band })))
    .sort((p, q) => p.x0 - q.x0);
  const runs: { x0: number; x1: number; bands: SteelBand[] }[] = [];
  for (const one of all) {
    const last = runs.at(-1);
    if (last !== undefined && one.x0 <= last.x1 + one.band.gapM + 1e-6) {
      last.x1 = Math.max(last.x1, one.x1);
      if (!last.bands.includes(one.band)) last.bands.push(one.band);
    } else runs.push({ x0: one.x0, x1: one.x1, bands: [one.band] });
  }
  return runs;
}

/**
 * Each side's runs. A tent's two sides stand on one line of top legs, so they run over the columns
 * either side fills, the second side's seen from its own end of the row: a panel out on one side
 * leaves an empty place on a whole frame, and both sides keep the same lines.
 */
export function tableRunsOf(ask: Pick<SteelRowAsk, 'form' | 'sides'>): SideRun[][] {
  const own = ask.sides.map((side) => runsOf(side.bands));
  const [first, second] = ask.sides;
  if (ask.form !== 'tent' || first === undefined || second === undefined) return own;
  const wide = sideWideOf(first.bands);
  const mirror = ({ x0, x1 }: { x0: number; x1: number }) => ({ x0: wide - x1, x1: wide - x0 });
  const gap = Math.max(0, ...first.bands.map((band) => band.gapM));
  const both: { x0: number; x1: number }[] = [];
  const stretches = [...(own[0] ?? []), ...(own[1] ?? []).map(mirror)].sort((p, q) => p.x0 - q.x0);
  for (const one of stretches) {
    const last = both.at(-1);
    if (last !== undefined && one.x0 <= last.x1 + gap + 1e-6) last.x1 = Math.max(last.x1, one.x1);
    else both.push({ x0: one.x0, x1: one.x1 });
  }
  return [
    both.map((run) => ({ ...run, bands: first.bands })),
    both
      .map(mirror)
      .reverse()
      .map((run) => ({ ...run, bands: second.bands })),
  ];
}

/** Where the legs stand along the rafter: front, back, and the fewest middles that keep each span. */
function legPlaces(sF: number, sB: number, most: number, top: boolean) {
  const between = legMiddlesOf(sF, sB, most);
  const middles = Array.from({ length: between }, (_, k) => ({
    s: sF + ((k + 1) * (sB - sF)) / (between + 1),
    end: 'middle' as const,
    mid: k,
  }));
  return [
    { s: sF, end: 'front' as const, mid: 0 },
    ...middles,
    { s: sB, end: top ? ('top' as const) : ('back' as const), mid: 0 },
  ];
}

const FRAME_PARTS = ['leg', 'rafter', 'purlin', 'brace'] as const;

/** The sections of a row's frame; the first part it names none for, where one is missing. */
export function frameSizesOf(ask: SteelRowAsk): FrameSizes | { readonly missing: SteelFramePart } {
  const sizes: Partial<Record<(typeof FRAME_PARTS)[number], SteelSize>> = {};
  for (const part of FRAME_PARTS) {
    const size = sizeFor(ask.frame, ask.hand, part);
    if (size === null) return { missing: part };
    sizes[part] = size;
  }
  return sizes as FrameSizes;
}

/** Half a foot, and the gap it keeps. */
function halfOf(ask: SteelRowAsk): number {
  const { foot } = ask.frame;
  const side = foot.kind === 'bolt' || foot.kind === 'roof' ? foot.plateMm[0] : foot.sizeMm[0];
  return side / MM_PER_M / 2 + footClearOf(ask.frame);
}

/**
 * Where a tent's two sides meet, along a side's own tilt: `meetS`, where the middle lines of its rafters do, right
 * under the panels' ridge, and `sR1`, where a side's rafter ends, so that the lower corners of two sawn ends keep
 * the gap. Rafters lie under the panels, so both stand lower than the ridge. The long bars of a sideways tent
 * have no such room: they stay at the ridge, where an engineer draws their joint.
 */
function ridgeOf(gapM: number, ridge: number, sideways: boolean, { table, sizes }: Ridge) {
  if (sideways) return { meetS: ridge, sR1: ridge - RIDGE_GAP_M };
  const level = Math.hypot(table.u[0], table.u[1]);
  const rise = table.u[2] / level;
  // The gap between the two sides is level; a side's own places run up its tilt.
  const top = ridge + (gapM / 2) * (1 / level - 1);
  const under = -rafterDownOf(sizes);
  const deep = sizeH(sizes.rafter) / 2;
  return { meetS: top - under * rise, sR1: top - (under + deep) * rise - RIDGE_GAP_M };
}

interface Ridge {
  readonly table: SteelTable;
  readonly sizes: Pick<FrameSizes, 'rafter' | 'purlin'>;
}

/** The rafter's middle over the panels' back: under it, by the purlin and half of itself. */
const rafterDownOf = ({ purlin, rafter }: Ridge['sizes']): number =>
  -sizeH(purlin) - sizeH(rafter) / 2;

/** The run's places up the tilt, for upright panels or for one sideways band. */
function upTheTilt(ask: SteelRowAsk, run: SideRun, sideways: boolean, on: Ridge) {
  const { bands } = run;
  const tent = ask.form === 'tent';
  const first = bands[0] as SteelBand;
  const deep = bandDeepOf(first);
  const ridge = tent ? deep + first.gapM / 2 : null;
  const { bars, clamps } = purlinsOf(ask, bands, run);
  const sFirst = bars[0]?.s ?? 0;
  const sLast = bars.at(-1)?.s ?? deep;
  const rules = ask.frame.rules;
  const sR0 = sideways ? first.size.upM * SIDEWAYS_IN_SHARE : sFirst - rules.rafterPastM;
  const highEnd = sideways ? deep - first.size.upM * SIDEWAYS_IN_SHARE : sLast + rules.rafterPastM;
  const top = ridge === null ? null : ridgeOf(first.gapM, ridge, sideways, on);
  const sR1 = top?.sR1 ?? highEnd;
  const { front, back } = legEndsUp({
    ...{ purlins: bars.map(({ s }) => s), deepM: deep, upM: first.size.upM, sideways },
    ridgeM: ridge,
  });
  const legsAt = legPlaces(front, back, rules.rafterSpanM, tent).map((place) =>
    place.end === 'top' && top !== null ? { ...place, s: top.meetS } : place,
  );
  // A sideways row's long bars lie on its legs, a line of them for each line of legs up the tilt.
  const longBars = legsAt.map(({ s }) => ({ s, x0: run.x0, x1: run.x1, id: null }));
  return { sR0, sR1, legsAt, bars: sideways ? longBars : bars, clamps: sideways ? [] : clamps };
}

/**
 * The longest piece a bar of a row's frame gives: the bar less its ragged end, which the cut plan
 * never uses, and no longer than people carry up; never shorter than the shortest piece.
 */
export function barMostOf(site: SteelSite, ask: Pick<SteelRowAsk, 'frame'>): number {
  const { frame } = ask;
  const bar = frame.barM.metres - frame.rules.sawRestMm / MM_PER_M;
  return Math.max(pieceLeastOf(frame), Math.min(bar, carryOf(frame, site.carryM) ?? bar));
}

/** A bolted foot's anchors in a slab: the share they reach at most, and their edge distance. */
export const anchorRuleOf = (site: Pick<SteelMakerSite, 'slabDepthShare' | 'fixingSizes'>) => ({
  depthShare: site.slabDepthShare,
  edgeMm: site.fixingSizes.anchorEdgeMm,
});

/** One run of a side, or `null` where the frame names no section for a part it needs. */
export function frameRunOf(
  site: SteelMakerSite,
  table: SteelRowAsk,
  side: number,
  run: SideRun,
): FrameRun | null {
  // Everything a run reads of the hand, it reads as its own side has it.
  const ask = askOnSide(table, side);
  const sizes = frameSizesOf(ask);
  const own = ask.sides[side];
  if ('missing' in sizes || own === undefined) return null;
  const sideways = run.bands.length === 1 && isSideways(run.bands[0] as SteelBand);
  const { frame } = ask;
  return {
    ask,
    side,
    table: own.table,
    roof: site.roofs[ask.roof],
    ...run,
    sizes,
    tall: ask.hold === 'walk_under',
    sideways,
    tent: ask.form === 'tent',
    span: rowSpanOf(ask),
    endMost: endShareMostOf(frame),
    ...upTheTilt(ask, run, sideways, { table: own.table, sizes }),
    hRaf: rafterDownOf(sizes),
    half: halfOf(ask),
    barM: barMostOf(site, ask),
    least: pieceLeastOf(frame),
    free: walkUnderFreeOf(frame, site),
    cap: site.cap,
    joints: site.joints,
    sections: site.sections,
    anchorRule: anchorRuleOf(site),
    clampPastMm: site.fixingSizes.clampPastMm,
  };
}

/** A part's place for the hand: its line's id where the row's lines are written down. */
export const placeOf = (id: PartId | null, end?: LegEnd, mid?: number): PartPlace => ({
  line: id,
  ...(end === undefined ? {} : { end }),
  ...(mid === undefined ? {} : { mid }),
});

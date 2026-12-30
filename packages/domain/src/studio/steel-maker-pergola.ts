import type { SteelBolt, SteelSize } from './steel';
import {
  dot3,
  minus3,
  placeOn,
  type SteelNote,
  type SteelPieces,
  type SteelTable,
  sizeH,
} from './steel-maker';
import { barCuts, clampOn, joinAt, joinSpots, jointClamp } from './steel-maker-bars';
import { raiseOf } from './steel-maker-braces';
import { NOTHING, type TableMade } from './steel-maker-frame';
import { boltFor, pieceLeastOf, sizeFor, walkUnderFreeOf } from './steel-maker-hand';
import {
  bandDeepOf,
  bandWideOf,
  leadOf,
  pitchOf,
  type SteelBand,
  type SteelMakerSite,
  type SteelRowAsk,
  sideWideOf,
  tierLowOf,
} from './steel-maker-input';
import { beamLines, stationsOf } from './steel-maker-lines';
import {
  type PergolaJoin,
  type PostMade,
  pergolaKnees,
  pergolaRods,
} from './steel-maker-pergola-joints';
import { type PostRun, post } from './steel-maker-pergola-posts';
import { overThings, type PergolaPlan, rain } from './steel-maker-pergola-under';
import { anchorRuleOf, BAR_PAST_M, barMostOf } from './steel-maker-run';

export type { PergolaPlan } from './steel-maker-pergola-under';

/**
 * A pergola: the walk-under frame shaped for people. Rows of one height and tilt side by
 * side in one line, less than its span apart, make one pergola, as deep as its deepest row. It has
 * posts only on its front and back lines, at most its span apart and over the slab's beams where a
 * person marked them, each foot inside the parapet's inner face and clear of what stands there, and
 * none inside, so the floor under it stays free; a beam from each front post to its back post carries
 * the purlins, joined where a purlin is cut, with sag rods past the rule's span and knees along the row
 * by the brace rule (`steel-maker-pergola-joints.ts`). A beam has no size unless the frame's source
 * names one: an engineer sizes it and its joints, and the head room under it is not final until then.
 * Every steel keeps the free height under it.
 */

/** Rows this near in height, turn and front line stand in one pergola. */
const SAME_M = 0.02;
const SAME_SIN = 0.02;
/** A beam with no size is drawn as deep as this, for its place only. */
export const BEAM_DRAWN_M = 0.1;

/** How far a row's panels reach along it, from its first panel edge, over every band of its front side. */
const wideOf = (ask: SteelRowAsk) => sideWideOf(ask.sides[0]?.bands ?? []);

/** Where another row's first corner stands in a row's own ways: along it and up it. */
function placeIn(table: SteelTable, other: SteelTable): readonly [number, number] {
  const off = minus3(other.corner, table.corner);
  return [dot3(off, table.a), dot3(off, table.u)];
}

/** How deep a row's panels stand up a lead's table: to the top of its deepest band. */
function deepIn(table: SteelTable, ask: SteelRowAsk): number {
  const side = ask.sides[0];
  if (side === undefined) return 0;
  const [, s] = placeIn(table, side.table);
  return Math.max(0, ...side.bands.map((band) => s + band.s + bandDeepOf(band)));
}

/** Whether a row stands in one pergola with a lead: one roof, height, turn and front line. */
function inLine(lead: SteelRowAsk, ask: SteelRowAsk): boolean {
  const [table, own] = [lead.sides[0]?.table, ask.sides[0]?.table];
  if (table === undefined || own === undefined || ask.roof !== lead.roof) return false;
  const [, s] = placeIn(table, own);
  return (
    Math.abs(ask.lowM - lead.lowM) <= SAME_M &&
    Math.abs(s) <= SAME_M &&
    Math.abs(1 - dot3(own.a, table.a)) <= SAME_SIN &&
    Math.abs(1 - dot3(own.u, table.u)) <= SAME_SIN
  );
}

/** A lead's pergola: the rows in line with it, grown while one stands within the span of either end. */
function grown(lead: SteelRowAsk, free: readonly SteelRowAsk[], taken: ReadonlySet<string>) {
  const table = lead.sides[0]?.table;
  const span = lead.frame.pergola?.spanM.metres ?? lead.frame.spanM.metres;
  const group = [lead];
  let [x0, x1] = [0, wideOf(lead)];
  const near = (ask: SteelRowAsk) => {
    const own = ask.sides[0]?.table;
    if (table === undefined || own === undefined) return false;
    const [x] = placeIn(table, own);
    return x <= x1 + span && x + wideOf(ask) >= x0 - span;
  };
  for (let grew = true; grew; ) {
    const next = free.find(
      (ask) => !taken.has(leadOf(ask)) && !group.includes(ask) && inLine(lead, ask) && near(ask),
    );
    grew = next !== undefined;
    if (next === undefined || table === undefined) continue;
    const [x] = placeIn(table, next.sides[0]?.table ?? table);
    group.push(next);
    [x0, x1] = [Math.min(x0, x), Math.max(x1, x + wideOf(next))];
  }
  return { group, x0, x1 };
}

/** The pergolas of the rows of pergola frames: groups side by side in one line, each led by its first. */
export function pergolasOf(asks: readonly SteelRowAsk[]): Map<string, PergolaPlan> {
  const out = new Map<string, PergolaPlan>();
  const free = asks.filter((ask) => ask.hold === 'walk_under' && ask.frame.ready === 'pergola');
  const taken = new Set<string>();
  for (const lead of free) {
    const table = lead.sides[0]?.table;
    if (taken.has(leadOf(lead)) || table === undefined) continue;
    const { group, x0, x1 } = grown(lead, free, taken);
    const deep = Math.max(...group.map((ask) => deepIn(table, ask)));
    for (const ask of group) {
      taken.add(leadOf(ask));
      const at = placeIn(table, ask.sides[0]?.table ?? table)[0];
      out.set(leadOf(ask), { lead: leadOf(lead), x0, x1, deep, at });
    }
  }
  return out;
}

/** What every purlin of a pergola row reads: its section, its bar, where its beams stand, its bolts. */
interface PurlinRun {
  readonly size: SteelSize;
  readonly barM: number;
  readonly least: number;
  readonly beamsAt: readonly number[];
  /** A clamp's bolt reaches this far past the panel's frame height, mm. */
  readonly clampPastMm: number;
  /** Where two pieces of a purlin are joined, and the joint's bolt. */
  readonly join: PergolaJoin;
  readonly joinBolt: SteelBolt;
}

/** The purlins of one band of a pergola row, on its beams, joined where cut, and their clamps; their places up it. */
function bandPurlins(ask: SteelRowAsk, band: SteelBand, run: PurlinRun): number[] {
  const { pieces, table, notes } = run.join;
  const share = ask.frame.clampShare.share;
  const ends = [band.x - BAR_PAST_M, band.x + bandWideOf(band) + BAR_PAST_M] as const;
  const used: number[] = [];
  const placed: number[] = [];
  const clamp = clampOn(pieces, ask, { frame: band, pastMm: run.clampPastMm });
  for (let k = 0; k < band.tiers; k++) {
    const low = tierLowOf(band, k);
    for (const s of [low + band.size.upM * share, low + band.size.upM * (1 - share)]) {
      placed.push(s);
      const at = (x: number) => placeOn(table, x, s, -sizeH(run.size) / 2);
      const spots = joinSpots(run.beamsAt, run.beamsAt);
      const cuts = barCuts(ends[0], ends[1], spots, run.barM, used, [], run.least);
      for (let i = 0; i + 1 < cuts.length; i++) {
        pieces.bar('purlin', run.size, at(cuts[i] as number), at(cuts[i + 1] as number), table.n);
        const ways = [table.n, table.a] as const;
        const size = run.size;
        if (i > 0)
          joinAt(pieces, run.join, notes, {
            size,
            at: at(cuts[i] as number),
            ways,
            bolt: run.joinBolt,
          });
      }
      const filled = (p: number) =>
        p >= 0 && p < band.across && band.filled.has(k * band.across + p);
      for (let j = 0; j <= band.across; j++) {
        const place = (offset: number) => placeOn(table, band.x + j * pitchOf(band) + offset, s, 0);
        const places = { l: filled(j - 1), r: filled(j), gap: band.gapM };
        jointClamp(pieces, places, place, table.n, table.a, clamp);
      }
    }
  }
  return placed;
}

/** The stations of a pergola's posts along its lead's row: over the beams below, else by its span. */
function stationsFor(
  site: SteelMakerSite,
  ask: SteelRowAsk,
  plan: PergolaPlan,
  notes: SteelNote[],
) {
  const kit = ask.frame.pergola;
  const table = ask.sides[0]?.table;
  const roof = site.roofs[ask.roof];
  if (kit === undefined || table === undefined || roof === undefined) return [];
  const span = kit.spanM.metres;
  const w = plan.x1 - plan.x0;
  // The panels hang past the end posts at most the pergola's overhang.
  const most = kit.overhangM.metres / span;
  const stretch = { table, x0: plan.x0, x1: plan.x1, span, end: kit.overhangM.metres };
  // Only the lead says what the beams below ask: every row of the pergola stands on its posts.
  const beams = beamLines(roof.beams, stretch, plan.lead === leadOf(ask) ? notes : []);
  if (beams !== null) return beams;
  return stationsOf(w, span, Math.min(ask.frame.endShare.share, most), null, most).map(
    (x) => x + plan.x0,
  );
}

/** What the lead of a pergola draws by: its plan, stations, sections, its purlins up it and its joins. */
interface LeadRun {
  readonly plan: PergolaPlan;
  readonly stations: readonly number[];
  readonly purlin: SteelSize;
  readonly leg: SteelSize;
  readonly notes: SteelNote[];
  readonly purlinsAt: readonly [number, number];
  readonly join: PergolaJoin;
}

/** The lead's posts, beams and rain, and what it says of its overhang and its head room. */
function leadSteel(pieces: SteelPieces, site: SteelMakerSite, ask: SteelRowAsk, run: LeadRun) {
  const { plan, stations, notes } = run;
  const kit = ask.frame.pergola;
  const roof = site.roofs[ask.roof];
  const table = ask.sides[0]?.table;
  if (kit === undefined || roof === undefined || table === undefined) return;
  const beam = kit.beams;
  if (beam === null) notes.push({ kind: 'engineer', why: 'beams' });
  const beamH = beam === null ? BEAM_DRAWN_M : sizeH(beam);
  const hBeam = -sizeH(run.purlin) - beamH / 2;
  let overhang = Math.max(
    (stations[0] ?? plan.x0) - plan.x0,
    plan.x1 - (stations.at(-1) ?? plan.x1),
  );
  let lowest = Number.POSITIVE_INFINITY;
  const posts: PostRun = {
    ...{ pieces, ask, roof, table, hBeam, beamH, leg: run.leg, notes },
    ...{ joints: site.joints, anchorRule: anchorRuleOf(site) },
  };
  const made = { front: [] as PostMade[], back: [] as PostMade[] };
  stations.forEach((x, line) => {
    for (const [end, s] of [
      ['front', 0],
      ['back', plan.deep],
    ] as const) {
      const one = post(posts, { x, s, line, end });
      overhang = Math.max(overhang, one.by);
      lowest = Math.min(lowest, one.over);
      made[end].push(one.made);
    }
    const [front, back] = [placeOn(table, x, 0, hBeam), placeOn(table, x, plan.deep, hBeam)];
    pieces.bar('beam', beam, front, back, table.a, line);
  });
  if (overhang > kit.overhangM.metres + 1e-6) notes.push({ kind: 'engineer', why: 'overhang' });
  const free = walkUnderFreeOf(ask.frame, site);
  // The posts of each line braced along the row to the purlin over them: the first and the last.
  const [first, last] = run.purlinsAt;
  pergolaKnees(run.join, made.front, { s: first, purlin: run.purlin, free });
  pergolaKnees(run.join, made.back, { s: last, purlin: run.purlin, free });
  // A beam with no size reaches an unknown depth below: the head room waits for the engineer's size.
  if (beam === null) notes.push({ kind: 'head_room_open' });
  else if (lowest < free - 1e-6)
    notes.push({ kind: 'head_room', m: lowest, raiseM: raiseOf(lowest, free) });
  overThings(site, ask, plan, { under: hBeam - beamH / 2, free }, notes);
  rain(pieces, ask, roof, plan, stations[0] ?? plan.x0, hBeam);
}

/** One row of a pergola: the lead draws the posts, beams and rain; every row its own purlins. */
export function pergolaSteel(
  pieces: SteelPieces,
  site: SteelMakerSite,
  ask: SteelRowAsk,
  plans: ReadonlyMap<string, PergolaPlan>,
): TableMade {
  const { frame, hand } = ask;
  if (frame.pergola === undefined) return { ...NOTHING, notes: [{ kind: 'asks', fact: 'maker' }] };
  const purlin = sizeFor(frame, hand, 'purlin');
  const leg = sizeFor(frame, hand, 'leg');
  if (purlin === null || leg === null)
    return { ...NOTHING, notes: [{ kind: 'no_size', part: purlin === null ? 'purlin' : 'leg' }] };
  const notes: SteelNote[] = [];
  const plan = plans.get(leadOf(ask));
  const side = ask.sides[0];
  if (plan === undefined || side === undefined) return { ...NOTHING, notes };
  for (let one = 1; one < ask.sides.length; one++) notes.push({ kind: 'side_off', side: one });
  const stations = stationsFor(site, ask, plan, notes);
  // The lead's stations, in this row's own ways: rows of one pergola stand in one line.
  const join: PergolaJoin = { pieces, ask, table: side.table, notes, ...site };
  const run: PurlinRun = {
    size: purlin,
    barM: barMostOf(site, ask),
    least: pieceLeastOf(frame),
    beamsAt: stations.map((x) => x - plan.at),
    clampPastMm: site.fixingSizes.clampPastMm,
    join,
    joinBolt: boltFor(frame, hand, 'bar_join'),
  };
  const ss = side.bands.flatMap((band) => bandPurlins(ask, band, run));
  const purlinsAt = [Math.min(...ss), Math.max(...ss)] as const;
  pergolaRods(join, run.beamsAt, purlinsAt, -sizeH(purlin) / 2);
  if (plan.lead !== leadOf(ask)) return { ...NOTHING, postsOf: plan.lead, notes };
  leadSteel(pieces, site, ask, { plan, stations, purlin, leg, notes, purlinsAt, join });
  // Its posts stand where the pergola's plan puts them: a hand's leg lines move none of them.
  return {
    ...NOTHING,
    lines: stations,
    ids: stations.map(() => null),
    spans: stations.slice(1).map((x, i) => x - (stations[i] as number)),
    legs: 2 * stations.length,
    notes,
  };
}

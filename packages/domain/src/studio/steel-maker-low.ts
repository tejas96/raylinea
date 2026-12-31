import { MM_PER_M } from '../format/measurement';
import type { SteelFoot, SteelSize } from './steel';
import { boltMadeOf, plyOf } from './steel-bolt-fit';
import {
  type BoltKey,
  type FootKey,
  flat3,
  legEndCode,
  minus3,
  placeOn,
  plus3,
  type SteelNote,
  type SteelPieces,
  type SteelTable,
  sizeH,
  times3,
  UP,
  type V3,
} from './steel-maker';
import { jointClamp } from './steel-maker-clamps';
import { type ClampHold, clampOn } from './steel-maker-fasten';
import { floorAt } from './steel-maker-floor';
import { NOTHING, type TableMade } from './steel-maker-frame';
import { boltFor, footClearOf, sizeFor } from './steel-maker-hand';
import {
  bandDeepOf,
  bandWideOf,
  clashAt,
  pitchOf,
  type SteelBand,
  type SteelMakerSite,
  type SteelRoofSite,
  type SteelRowAsk,
  sideWideOf,
  tierLowOf,
} from './steel-maker-input';
import { BOLT_IN_RAFTER } from './steel-maker-legs';
import { runsOf, tableRunsOf } from './steel-maker-run';

/**
 * A low frame held by weight: a base rail under each joint between panels and at the
 * row's two ends, on rubber mats, a short front post, a back post, a rail up the tilt, each post bolted
 * at its foot to the base rail and at its top to the rail up the tilt. On a frame held
 * only by weight the number of blocks is the wind check, so the maker never counts or places them: they
 * come from the frame maker's table or the engineer (`frame.ballast`), and Parts says so. A joint
 * stands under its panels' joint, where its clamps hold them, so it never moves along the row: a mat
 * that meets something slides along its base rail, and one that finds no free place is marked. A
 * tent's two sides each stand on their own joints, back to back over the same lines.
 */

/** The posts stand this share of a panel in from its low and its high edge. */
const POST_IN_SHARE = 0.08;
/** The base rail reaches this far in front of the front post and behind the back one. */
const BASE_FRONT_M = 0.1;
const BASE_BACK_M = 0.15;
/** The base rail lies this far over the floor (its mat), and a post starts this far up. */
const BASE_UP_M = 0.03;
const POST_UP_M = 0.05;
const MAT_UP_M = 0.005;
/** The rail up the tilt passes each post by this much. */
const RAIL_PAST_M = 0.1;
/** A base rail at the row's end stands this far inside its last panel. */
const END_IN_M = 0.05;
/**
 * Mats lie at these shares of the base rail, the front one and the back one, and slide along it in
 * steps this long to clear a thing. Clamps hold each panel at these shares of its length: the shares
 * of the prototype's weights frame, ours, confirm with the frame maker's sheet.
 */
const MATS_AT = [0.12, 0.88] as const;
const MAT_STEP_M = 0.05;
const CLAMPS_AT = [0.22, 0.78];
/** Two joints of a table this near each other along it make one line. */
const SAME_LINE_M = 0.01;

const lerp = (a: V3, b: V3, t: number): V3 => plus3(times3(a, 1 - t), times3(b, t));

/** The clamps of one joint between panels, on its rail up the tilt, each held by `clamp`'s bolt. */
function jointClamps(
  pieces: SteelPieces,
  table: SteelTable,
  band: SteelBand,
  j: number,
  clamp: ClampHold,
) {
  const filled = (p: number, k: number) =>
    p >= 0 && p < band.across && band.filled.has(k * band.across + p);
  for (let k = 0; k < band.tiers; k++) {
    for (const q of CLAMPS_AT) {
      const s = tierLowOf(band, k) + band.size.upM * q;
      const at = (offset: number) => placeOn(table, band.x + j * pitchOf(band) + offset, s, 0);
      const places = { l: filled(j - 1, k), r: filled(j, k), gap: band.gapM };
      jointClamp(pieces, places, at, table.n, table.a, clamp);
    }
  }
}

/** The sections of a weights frame: its base rail, its posts, its rail up the tilt. */
interface LowSizes {
  readonly rail: SteelSize;
  readonly post: SteelSize;
  readonly up: SteelSize;
}

/** What every joint of one table reads. */
interface Low {
  readonly roof: SteelRoofSite | undefined;
  readonly sizes: LowSizes;
  /** The mats' foot, its key, and how far a mat keeps from what it must not lie on. */
  readonly mat: { readonly key: FootKey; readonly half: number } | null;
  /** The clamps' bolt by the band's frame height, and a post's bolt to the base rail or the rail up the tilt. */
  readonly clamp: (band: SteelBand) => ClampHold;
  readonly post: BoltKey;
  readonly notes: SteelNote[];
}

/** The nearest share of its half of the rail from `a` to `b` where a mat clears what it meets; `null`: none. */
function slid(
  roof: SteelRoofSite,
  mat: NonNullable<Low['mat']>,
  rail: readonly [V3, V3],
  t: number,
) {
  const [a, b] = rail;
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const step = MAT_STEP_M / long;
  // A mat keeps to its half of the rail, and stays on it.
  const [lo, hi] = t < 0.5 ? [mat.half / long, 0.5] : [0.5, 1 - mat.half / long];
  for (let k = 1; k * step <= 0.5; k++) {
    for (const q of [t + k * step, t - k * step]) {
      if (q < lo || q > hi) continue;
      const moved = lerp(a, b, q);
      if (clashAt(roof, moved, mat.half) === null) return moved;
    }
  }
  return null;
}

/** Where a mat lies on its base rail from `a` to `b`: its own share, or the nearest free one; a mat with none is marked. */
function matPlace(
  low: Low,
  rail: readonly [V3, V3],
  t: number,
  at: { line: number; end: number; side: number },
): V3 {
  const own = lerp(rail[0], rail[1], t);
  const { roof, mat } = low;
  if (roof === undefined || mat === null) return own;
  const why = clashAt(roof, own, mat.half);
  if (why === null) return own;
  const moved = slid(roof, mat, rail, t);
  const { line, end, side } = at;
  if (moved === null) low.notes.push({ kind: 'stuck', line, side, feet: [{ end, why }] });
  return moved ?? own;
}

/** One joint between panels: its base rail on two mats, its two posts, its rail up the tilt, its clamps. */
function joint(
  pieces: SteelPieces,
  low: Low,
  table: SteelTable,
  band: SteelBand,
  at: { readonly x: number; readonly j: number; readonly line: number; readonly side: number },
) {
  const { roof, sizes } = low;
  const h = sizeH(sizes.rail);
  const deep = bandDeepOf(band);
  const [sF, sB] = [
    band.s + band.size.upM * POST_IN_SHARE,
    band.s + deep - band.size.upM * POST_IN_SHARE,
  ];
  const onFloor = (q: V3, lift: number): V3 => [
    q[0],
    q[1],
    floorAt(roof, table.deck, q[0], q[1]) + lift,
  ];
  const away = flat3(table.u);
  const { x, line } = at;
  const [front, back] = [placeOn(table, x, sF, -h / 2), placeOn(table, x, sB, -h / 2)];
  const a = onFloor(minus3(front, times3(away, BASE_FRONT_M)), BASE_UP_M);
  const b = onFloor(plus3(back, times3(away, BASE_BACK_M)), BASE_UP_M);
  pieces.bar('base', sizes.rail, a, b, UP, line);
  const ends = [legEndCode('front'), legEndCode('back')] as const;
  pieces.bar('leg', sizes.post, onFloor(front, POST_UP_M), front, table.a, line, ends[0]);
  pieces.bar('leg', sizes.post, onFloor(back, POST_UP_M), back, table.a, line, ends[1]);
  // Each post's bolt at its top, through the rail up the tilt, and at its foot, through the base rail.
  [front, back].forEach((top, k) => {
    const more = { line, end: ends[k] as number, bolt: low.post, side: BOLT_IN_RAFTER };
    pieces.spot('bolt', top, table.a, table.u, more);
    pieces.spot('bolt', onFloor(top, POST_UP_M), table.a, table.u, more);
  });
  const rail = [
    placeOn(table, x, sF - RAIL_PAST_M, -h / 2),
    placeOn(table, x, sB + RAIL_PAST_M, -h / 2),
  ] as const;
  pieces.bar('rafter', sizes.up, rail[0], rail[1], table.n, line);
  MATS_AT.forEach((t, k) => {
    const where = { line, end: ends[k] as number, side: at.side };
    const place = onFloor(matPlace(low, [a, b], t, where), MAT_UP_M);
    const key = low.mat === null ? {} : { key: low.mat.key };
    pieces.spot('mat', place, UP, away, { line, end: ends[k], ...key });
  });
  jointClamps(pieces, table, band, at.j, low.clamp(band));
}

/** A joint of a side: its band and column, where it stands in its side's ways and in side 0's. */
interface Joint {
  readonly side: number;
  readonly band: SteelBand;
  readonly j: number;
  readonly x: number;
  readonly firstX: number;
  readonly run: number;
}

/** The joints of each side: under each joint of a run's panels, and inside its two ends. */
function jointsOf(ask: SteelRowAsk): Joint[] {
  const runs = ask.form === 'tent' ? tableRunsOf(ask) : null;
  const wide = sideWideOf(ask.sides[0]?.bands ?? []);
  const out: Joint[] = [];
  let count = 0;
  ask.sides.forEach((side, k) => {
    const own = runs?.[k] ?? side.bands.flatMap((band) => runsOf([band]));
    for (const run of own) {
      count += 1;
      for (const band of run.bands) {
        const from = Math.max(run.x0, band.x);
        const to = Math.min(run.x1, band.x + bandWideOf(band));
        const first = Math.round((from - band.x) / pitchOf(band));
        const last = Math.round((to + band.gapM - band.x) / pitchOf(band));
        for (let j = first; j <= last; j++) {
          const raw = band.x + j * pitchOf(band) - band.gapM / 2;
          const x = Math.max(run.x0 + END_IN_M, Math.min(run.x1 - END_IN_M, raw));
          out.push({ side: k, band, j, x, firstX: k === 0 ? x : wide - x, run: count });
        }
      }
    }
  });
  return out;
}

/** The mats' foot: the frame's, where it is a mat. */
function matOf(pieces: SteelPieces, ask: SteelRowAsk): Low['mat'] {
  const foot: SteelFoot = ask.frame.foot;
  if (foot.kind !== 'mat') return null;
  return {
    key: pieces.footKey(foot),
    half: foot.sizeMm[0] / MM_PER_M / 2 + footClearOf(ask.frame),
  };
}

/**
 * The table's lines from its joints, in order along it: joints a table's sides or bands share stand
 * within a centimetre of each other and make one line, whichever side of a centimetre mark they fall.
 */
function linesOfJoints(joints: readonly Joint[]): { lines: number[]; lineOf: Map<Joint, number> } {
  const lines: number[] = [];
  const lineOf = new Map<Joint, number>();
  for (const one of [...joints].sort((p, q) => p.firstX - q.firstX)) {
    const last = lines.at(-1);
    if (last === undefined || one.firstX - last > SAME_LINE_M) lines.push(one.firstX);
    lineOf.set(one, lines.length - 1);
  }
  return { lines, lineOf };
}

/** A post's bolt: the frame's leg to rafter bolt, as long as the post's wall and the rail's take. */
function postBolt(pieces: SteelPieces, site: SteelMakerSite, ask: SteelRowAsk, sizes: LowSizes) {
  const given = boltFor(ask.frame, ask.hand, 'leg_rafter');
  const path = { plies: [plyOf(sizes.post, sizes.post.b), plyOf(sizes.up, sizes.up.h)] };
  return pieces.boltKey(boltMadeOf(given, [path], 1, site.joints));
}

/** A weights frame's steel for one table. */
export function lowSteel(pieces: SteelPieces, site: SteelMakerSite, ask: SteelRowAsk): TableMade {
  const { frame, hand } = ask;
  const rail = sizeFor(frame, hand, 'rail');
  if (rail === null) return { ...NOTHING, notes: [{ kind: 'no_size', part: 'rail' }] };
  const notes: SteelNote[] = [];
  const own = (part: 'leg' | 'rafter'): SteelSize => {
    const size = sizeFor(frame, hand, part);
    if (size !== null) return size;
    notes.push({ kind: 'size_from', part, from: 'rail' });
    return rail;
  };
  const sizes = { rail, post: own('leg'), up: own('rafter') };
  const low: Low = {
    ...{ roof: site.roofs[ask.roof], sizes, mat: matOf(pieces, ask), notes },
    clamp: (band) => clampOn(pieces, ask, { frame: band, pastMm: site.fixingSizes.clampPastMm }),
    post: postBolt(pieces, site, ask, sizes),
  };
  const joints = jointsOf(ask);
  const { lines, lineOf } = linesOfJoints(joints);
  const spans: number[] = [];
  joints.forEach((one, i) => {
    const table = ask.sides[one.side]?.table;
    if (table === undefined) return;
    pieces.tentSide(one.side);
    const at = { x: one.x, j: one.j, line: lineOf.get(one) ?? 0, side: one.side };
    joint(pieces, low, table, one.band, at);
    const prev = joints[i - 1];
    if (one.side === 0 && prev?.run === one.run && prev.band === one.band)
      spans.push(one.x - prev.x);
  });
  pieces.tentSide(0);
  // Its posts stand on the panels' joints: a hand's leg lines move none of them.
  const legs = 2 * joints.length;
  const ids = lines.map(() => null);
  return { lines, ids, stubbed: [], spans, legs, handLines: false, notes };
}

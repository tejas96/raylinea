import type { SteelBolt, SteelSize } from './steel';
import { type BoltPly, boltMadeOf, flatPly, plyOf } from './steel-bolt-fit';
import {
  minus3,
  placeOn,
  plus3,
  raised3,
  type SteelNote,
  type SteelPieces,
  type SteelTable,
  sizeB,
  sizeH,
  times3,
  unit3,
  type V3,
} from './steel-maker';
import { BRACE_PAST_M } from './steel-maker-braces';
import { cleatOf, engineerDraws } from './steel-maker-fasten';
import { boltFor, braceStands, sizeFor } from './steel-maker-hand';
import type { SteelMakerSite, SteelRowAsk } from './steel-maker-input';

/**
 * What joins a pergola's steel beside its posts and beams: a sag rod in each bay of a
 * row's purlins past the rule's span (MNRE: past 3 m), and the walk-under frames' brace rule along the
 * row — a short knee from each post to the purlin over it in the first bay and every few bays after it,
 * ending on a cleat, its bolts through the post and the cleat, each knee hanging no lower than the free
 * height where the post is tall enough. Its beams have no size until an engineer gives one, so the
 * joints on them — post to beam, beam to purlin, a knee across — are the engineer's, with the beams.
 */

/** A knee shorter down its post than this does not brace it (ours, confirm). */
const KNEE_LEAST_M = 0.15;

/** What a pergola row's joints read: its table, frame and the market's joints. */
export interface PergolaJoin {
  readonly pieces: SteelPieces;
  readonly ask: SteelRowAsk;
  readonly table: SteelTable;
  readonly joints: SteelMakerSite['joints'];
  readonly sections: SteelMakerSite['sections'];
  readonly notes: SteelNote[];
}

/**
 * Sag rods of a row: one at the middle of each bay between its beams (`beamsAt`, along the row) wider
 * than the rule's span, across the purlins from the first (`s0`) to the last (`s1`), `h` out of the back.
 */
export function pergolaRods(
  join: PergolaJoin,
  beamsAt: readonly number[],
  [s0, s1]: readonly [number, number],
  h: number,
) {
  const most = join.ask.frame.rules.sagRodM;
  if (s1 - s0 < 1e-6) return;
  beamsAt.forEach((x, i) => {
    const next = beamsAt[i + 1];
    if (next === undefined || next - x <= most + 1e-6) return;
    const mid = (x + next) / 2;
    const [from, to] = [placeOn(join.table, mid, s0, h), placeOn(join.table, mid, s1, h)];
    join.pieces.bar('rod', null, from, to, join.table.a);
  });
}

/** A post as its knees read it: its top under the beam, its foot, its section and its line. */
export interface PostMade {
  readonly x: number;
  readonly top: V3;
  readonly floor: number;
  readonly size: SteelSize;
  readonly line: number;
}

/**
 * One knee from a post to the purlin over it, `way` along the row (1 or −1): its top on the purlin's
 * underside at the frame's knee length along, its foot down the post — the knee length, or less where
 * that would hang under the free height `free`, but never under the least that braces it.
 */
function knee(
  join: PergolaJoin,
  post: PostMade,
  on: { readonly s: number; readonly purlin: SteelSize; readonly free: number },
  way: number,
) {
  const { pieces, ask, table } = join;
  const { frame, hand } = ask;
  const size = sizeFor(frame, hand, 'brace');
  if (size === null) return;
  const along = frame.rules.kneeM;
  const to = placeOn(table, post.x + way * along, on.s, -sizeH(on.purlin));
  const below = BRACE_PAST_M + Math.max(sizeH(size), sizeB(size)) / 2;
  const room = to[2] - post.floor - on.free - below;
  const drop = Math.max(Math.min(along, room), Math.min(along, KNEE_LEAST_M));
  const from = raised3(post.top, Math.min(0, to[2] - drop - post.top[2]));
  const dir = unit3(minus3(to, from));
  const past = times3(dir, BRACE_PAST_M);
  pieces.bar('knee', size, minus3(from, past), plus3(to, past), table.u, post.line);
  const given = boltFor(frame, hand, 'brace');
  const cleat = cleatOf(pieces, { ...join, ask }, boltFor(frame, hand, 'rafter_purlin'), {
    under: size,
    held: on.purlin,
    slot: true,
  });
  const atPost = [flatPly(size.t), plyOf(post.size, post.size.h)];
  braceBolt(join, given, [from, dir], atPost, post.line);
  if (cleat === null) {
    engineerDraws(join.notes, 'cleat');
    return;
  }
  braceBolt(join, given, [to, dir], [flatPly(size.t), flatPly(cleat.angle.t)], post.line);
  pieces.spot('cleat', to, table.n, table.u, { line: post.line, key: cleat.key, bolt: cleat.bolt });
}

/** A brace's bolts at one end, through the knee and what it meets there. */
function braceBolt(
  join: PergolaJoin,
  given: SteelBolt,
  [at, way]: readonly [V3, V3],
  plies: readonly BoltPly[],
  line: number,
) {
  const made = boltMadeOf(given, [{ plies }], given.n, join.joints);
  join.pieces.spot('brace_bolt', at, join.table.u, way, { line, bolt: join.pieces.boltKey(made) });
}

/**
 * Knees along the row, by the walk-under frames' rule: in the first bay and every `braceEvery` bays
 * after it, one from each post of the bay's two lines (`lines`, front or back) toward the other, to the
 * purlin over the posts (`s`).
 */
export function pergolaKnees(
  join: PergolaJoin,
  lines: readonly (PostMade | undefined)[],
  on: { readonly s: number; readonly purlin: SteelSize; readonly free: number },
) {
  const { rules } = join.ask.frame;
  const every = Math.max(1, Math.round(rules.braceEvery));
  for (let i = 0; i + 1 < lines.length; i++) {
    const [a, b] = [lines[i], lines[i + 1]];
    if (a === undefined || b === undefined) continue;
    if (!braceStands(join.ask.hand, join.ask.frame, null, 'along', i % every === 0)) continue;
    knee(join, a, on, 1);
    knee(join, b, on, -1);
  }
}

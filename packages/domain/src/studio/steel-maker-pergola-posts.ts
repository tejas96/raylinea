import { MM_PER_M } from '../format/measurement';
import type { SteelSize } from './steel';
import { castBoltMadeOf } from './steel-bolt-fit';
import { CAST_FEET } from './steel-list-feet';
import {
  dot3,
  flat3,
  legEndCode,
  minus3,
  placeOn,
  plus3,
  raised3,
  type SteelNote,
  type SteelPieces,
  type SteelTable,
  times3,
  UP,
  type V3,
} from './steel-maker';
import { floorAt } from './steel-maker-floor';
import { boltFor, footClearOf, footFor, sizeFor } from './steel-maker-hand';
import {
  clashAt,
  type SteelMakerSite,
  type SteelRoofSite,
  type SteelRowAsk,
} from './steel-maker-input';
import { footAnchors } from './steel-maker-leg-foot';
import type { PostMade } from './steel-maker-pergola-joints';
import { placeOf } from './steel-maker-run';

/**
 * A pergola's posts: each on its front or back line, its foot moved in from past the
 * roof's edge until it stands clear of the parapet's inner face and of what stands on the roof, its
 * plate and its anchors round it (`footAnchors`) — on a cast block where its foot is one — its size, foot
 * and bolts a person's where they set them.
 */

/** A post moves in from the outer face, and off what it meets, in steps this long, at most this far. */
const IN_STEP_M = 0.05;
const IN_MOST_M = 2;

/** What every post of a pergola reads. */
export interface PostRun {
  readonly pieces: SteelPieces;
  readonly ask: SteelRowAsk;
  readonly roof: SteelRoofSite;
  readonly table: SteelTable;
  /** The beams' middle out of the panels' back, and how deep they are drawn. */
  readonly hBeam: number;
  readonly beamH: number;
  /** The frame's leg section, where a person set none for a post. */
  readonly leg: SteelSize;
  readonly notes: SteelNote[];
  /** How the joints are made, and a bolted foot's anchors in the slab (`anchorRuleOf`). */
  readonly joints: SteelMakerSite['joints'];
  readonly anchorRule: { readonly depthShare: number; readonly edgeMm: number };
}

/**
 * A post's foot, moved in along `inward` until it stands clear; how far it moved, and what it still
 * meets where no place within reach is clear.
 */
function footIn(roof: SteelRoofSite, at: V3, inward: V3, half: number) {
  for (let by = 0; by <= IN_MOST_M + 1e-9; by += IN_STEP_M) {
    const p = plus3(at, times3(inward, by));
    if (clashAt(roof, p, half) === null) return { at: p, by, why: null };
  }
  return { at, by: 0, why: clashAt(roof, at, half) };
}

/**
 * One post at `x` along the lead's row, on its front or back line (`s` up its table): its leg, plate
 * and anchors. How far its foot moved in, and how high its top stands over the floor.
 */
export function post(
  run: PostRun,
  at: {
    readonly x: number;
    readonly s: number;
    readonly line: number;
    readonly end: 'front' | 'back';
  },
): { readonly by: number; readonly over: number; readonly made: PostMade } {
  const { pieces, ask, roof, table, notes } = run;
  const { frame, hand } = ask;
  const away = flat3(table.u);
  const inward = at.end === 'front' ? away : times3(away, -1);
  const place = placeOf(null, at.end);
  const foot = footFor(frame, hand, place);
  // Cast on a block, the plate stands on its top and the block is what must stand clear.
  const cast = CAST_FEET.includes(foot.kind);
  const lift = cast ? foot.sizeMm[2] / MM_PER_M : 0;
  const half = (cast ? foot.sizeMm : foot.plateMm)[0] / MM_PER_M / 2 + footClearOf(frame);
  const head = placeOn(table, at.x, at.s, run.hBeam);
  const floorZ = floorAt(roof, table.deck, head[0], head[1]);
  const moved = footIn(roof, [head[0], head[1], floorZ], inward, half);
  const end = legEndCode(at.end);
  const spot = { line: at.line, end };
  if (moved.why !== null)
    notes.push({ kind: 'stuck', line: at.line, feet: [{ end, why: moved.why }] });
  const upPlan = Math.hypot(table.u[0], table.u[1]) || 1;
  const ds = dot3(minus3(moved.at, [head[0], head[1], floorZ]), away) / upPlan;
  const top = raised3(placeOn(table, at.x, at.s + ds, run.hBeam), -run.beamH / 2);
  const on = raised3(moved.at, lift);
  const base = raised3(on, foot.plateMm[2] / MM_PER_M);
  const size = sizeFor(frame, hand, 'leg', place) ?? run.leg;
  pieces.bar('leg', size, base, top, table.a, at.line, end);
  const key = pieces.footKey(foot);
  const along = flat3(table.a);
  pieces.spot('plate', on, UP, along, { ...spot, key, long: foot.plateMm[0] / MM_PER_M });
  if (cast)
    pieces.spot('block', moved.at, UP, along, {
      ...spot,
      key,
      long: foot.sizeMm[0] / MM_PER_M,
    });
  const anchor = boltFor(frame, hand, 'anchor', place);
  const fitted = cast ? castBoltMadeOf(anchor, run.joints) : anchor;
  const where = { at: on, along, across: away };
  const check = { roof, joints: run.joints, ...run.anchorRule, notes };
  footAnchors(pieces, where, foot, anchor, { ...spot, bolt: pieces.boltKey(fitted) }, check);
  const made = { x: at.x, top, floor: floorZ, size, line: at.line };
  return { by: moved.by, over: top[2] - floorZ, made };
}

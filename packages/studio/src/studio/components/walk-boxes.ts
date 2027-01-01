import type { WalkDrawn } from '@raylinea/data/react';
import type { WalkStairs } from '@raylinea/domain';
import { Quaternion, Vector3 } from 'three';
import { sceneVectorAt } from './scene-point';

/**
 * A walkway's parts as boxes in the scene: its walking surface and the slats of a
 * grating, its stringers, rails, posts and toe boards, its posts or brackets, its ladder or stairs. Each box
 * is a place, a turn and three sizes, so one instanced mesh draws every box of one colour. The scene's
 * ways are east, up and south (`-north`).
 */

export interface WalkBox {
  readonly at: Vector3;
  readonly turn: Quaternion;
  readonly size: Vector3;
  /** A metal part (a rail, a post, a stringer, a ladder), or the walking surface itself. */
  readonly metal: boolean;
  /** The walking surface: drawn wide enough to see from any view (`StudioSteelWalkways`). */
  readonly deck?: true;
}

/** In metres. */
const DECK_M = { grating: 0.04, pads: 0.03, pavers: 0.05, path: 0.006, steps: 0.04 } as const;
const SLAT_EVERY_M = 0.12;
const SLAT_M = 0.012;
const STRINGER_M = 0.06;
const RAIL_BAR_M = 0.035;
const POST_M = 0.045;
const TOE_M = 0.15;
const TOE_THICK_M = 0.01;
const PAD_M = 0.5;
const PAD_GAP_M = 0.06;
const BRACKET_M = 0.18;
const RUNG_EVERY_M = 0.3;
const LADDER_WIDE_M = 0.45;
const CAGE_FROM_M = 2.2;
const CAGE_EVERY_M = 0.7;
const CAGE_WIDE_M = 0.7;
/** A rail's middle bar stands at this share of its height; a box's middle is halfway along it. */
const MIDDLE = 0.5;
/** A box thinner or shorter than this is not drawn. */
const THINNEST_M = 1e-3;

type Up = NonNullable<WalkDrawn['up']>;

const X = new Vector3(1, 0, 0);
const scene = (at: { east: number; north: number; up: number }) =>
  sceneVectorAt(at.east, at.north, at.up);

/** A box from `a` to `b`, `wide` across and `high` up, its top at their height plus `top`. */
function between(
  a: Vector3,
  b: Vector3,
  wide: number,
  high: number,
  metal: boolean,
): WalkBox | null {
  const way = b.clone().sub(a);
  const long = way.length();
  if (long < THINNEST_M) return null;
  const turn = new Quaternion().setFromUnitVectors(X, way.normalize());
  const at = a.clone().lerp(b, MIDDLE);
  return { at, turn, size: new Vector3(long, high, wide), metal };
}

/** A post straight up from `foot`, `high` tall. */
function post(foot: Vector3, high: number, thick: number, metal: boolean): WalkBox {
  return {
    at: foot.clone().add(new Vector3(0, high / 2, 0)),
    turn: new Quaternion(),
    size: new Vector3(thick, Math.max(high, THINNEST_M), thick),
    metal,
  };
}

/** The flat way square to a stretch, to its right as one walks it. */
const rightOf = (a: Vector3, b: Vector3) => {
  const way = b.clone().sub(a).setY(0).normalize();
  return new Vector3(-way.z, 0, way.x);
};

function surfaceOf(walk: WalkDrawn, a: Vector3, b: Vector3, out: WalkBox[]) {
  const deck = DECK_M[walk.look];
  const down = new Vector3(0, -deck / 2, 0);
  if (walk.look === 'pads' || walk.look === 'pavers' || walk.look === 'steps') {
    const long = a.distanceTo(b);
    const count = Math.max(1, Math.floor(long / (PAD_M + PAD_GAP_M)));
    for (let i = 0; i < count; i++) {
      const from = a
        .clone()
        .lerp(b, (i * (PAD_M + PAD_GAP_M)) / long)
        .add(down);
      const to = a
        .clone()
        .lerp(b, Math.min(1, (i * (PAD_M + PAD_GAP_M) + PAD_M) / long))
        .add(down);
      const box = between(from, to, walk.widthM, deck, false);
      if (box !== null) out.push({ ...box, deck: true });
    }
    return;
  }
  const deckBox = between(a.clone().add(down), b.clone().add(down), walk.widthM, deck, false);
  if (deckBox !== null) out.push({ ...deckBox, deck: true });
  if (walk.look !== 'grating') return;
  // The grating's bearing bars across, so it reads as grating and not a plank.
  const long = a.distanceTo(b);
  const side = rightOf(a, b).multiplyScalar(walk.widthM / 2);
  for (let m = SLAT_EVERY_M / 2; m < long; m += SLAT_EVERY_M) {
    const at = a
      .clone()
      .lerp(b, m / long)
      .add(new Vector3(0, SLAT_M / 2, 0));
    const box = between(at.clone().sub(side), at.clone().add(side), SLAT_M, SLAT_M, false);
    if (box !== null) out.push(box);
  }
}

function railsOf(
  walk: WalkDrawn,
  a: Vector3,
  b: Vector3,
  first: boolean,
  last: boolean,
  out: WalkBox[],
) {
  const { rails } = walk;
  const half = rightOf(a, b).multiplyScalar(walk.widthM / 2);
  const side = (sign: 1 | -1, rail: boolean, toe: boolean) => {
    const p = a.clone().addScaledVector(half, sign);
    const q = b.clone().addScaledVector(half, sign);
    if (rail) {
      for (const share of [1, MIDDLE]) {
        const up = new Vector3(0, rails.heightM * share, 0);
        const bar = between(p.clone().add(up), q.clone().add(up), RAIL_BAR_M, RAIL_BAR_M, true);
        if (bar !== null) out.push(bar);
      }
      out.push(post(p, rails.heightM, POST_M, true), post(q, rails.heightM, POST_M, true));
    }
    if (toe) {
      const up = new Vector3(0, TOE_M / 2, 0);
      const board = between(p.clone().add(up), q.clone().add(up), TOE_THICK_M, TOE_M, true);
      if (board !== null) out.push(board);
    }
  };
  side(1, rails.right, rails.toeRight);
  side(-1, rails.left, rails.toeLeft);
  const end = (at: Vector3, closed: boolean) => {
    if (!closed) return;
    const up = new Vector3(0, rails.heightM, 0);
    const bar = between(
      at.clone().sub(half).add(up),
      at.clone().add(half).add(up),
      RAIL_BAR_M,
      RAIL_BAR_M,
      true,
    );
    if (bar !== null) out.push(bar);
  };
  if (first) end(a, rails.start);
  if (last) end(b, rails.end);
}

function stringersOf(walk: WalkDrawn, a: Vector3, b: Vector3, out: WalkBox[]) {
  if (walk.look !== 'grating') return;
  const half = rightOf(a, b).multiplyScalar(walk.widthM / 2 - STRINGER_M / 2);
  const down = new Vector3(0, -DECK_M.grating - STRINGER_M / 2, 0);
  for (const sign of [1, -1]) {
    const p = a.clone().addScaledVector(half, sign).add(down);
    const q = b.clone().addScaledVector(half, sign).add(down);
    const box = between(p, q, STRINGER_M / 2, STRINGER_M, true);
    if (box !== null) out.push(box);
  }
}

/** The flat ways out past the end a way up stands at, and across it. */
function waysOf(up: Up) {
  const away = sceneVectorAt(up.out.east, up.out.north, 0);
  return { away, across: new Vector3(-away.z, 0, away.x) };
}

/** A ladder up from its foot, its rungs, and past the guard height a cage of hoops. */
function ladderOf(up: Up, out: WalkBox[]) {
  const { downM, cage } = up;
  const { away, across } = waysOf(up);
  const foot = scene(up.at).add(new Vector3(0, -downM, 0));
  const half = across.clone().multiplyScalar(LADDER_WIDE_M / 2);
  for (const sign of [1, -1])
    out.push(post(foot.clone().addScaledVector(half, sign), downM + 1, POST_M, true));
  const bar = (from: Vector3, to: Vector3) => {
    const box = between(from, to, RAIL_BAR_M, RAIL_BAR_M, true);
    if (box !== null) out.push(box);
  };
  for (let m = RUNG_EVERY_M; m < downM; m += RUNG_EVERY_M) {
    const at = foot.clone().add(new Vector3(0, m, 0));
    bar(at.clone().sub(half), at.clone().add(half));
  }
  if (!cage) return;
  const back = away.clone().multiplyScalar(CAGE_WIDE_M);
  for (let m = CAGE_FROM_M; m < downM + 1; m += CAGE_EVERY_M) {
    const at = foot.clone().add(new Vector3(0, m, 0));
    bar(at.clone().sub(half), at.clone().sub(half).add(back));
    bar(at.clone().add(half), at.clone().add(half).add(back));
    bar(at.clone().sub(half).add(back), at.clone().add(half).add(back));
  }
}

/** Stairs down away from the walkway, a tread for each rise, between two stringers. */
function stairsOf(up: Up, stairs: WalkStairs, walk: WalkDrawn, out: WalkBox[]) {
  const { downM } = up;
  const { away, across } = waysOf(up);
  const { steps, riseM, goingM, runM } = stairs;
  const top = scene(up.at);
  for (let i = 0; i < steps; i++) {
    const at = top
      .clone()
      .addScaledVector(away, (i + 1) * goingM)
      .add(new Vector3(0, -(i + 1) * riseM, 0));
    const side = across.clone().multiplyScalar(walk.widthM / 2);
    const tread = between(
      at.clone().sub(side),
      at.clone().add(side),
      goingM,
      DECK_M.grating,
      false,
    );
    if (tread !== null) out.push(tread);
  }
  const low = top
    .clone()
    .addScaledVector(away, runM)
    .add(new Vector3(0, -downM, 0));
  for (const sign of [1, -1]) {
    const off = across.clone().multiplyScalar((sign * walk.widthM) / 2);
    const stringer = between(
      top.clone().add(off),
      low.clone().add(off),
      STRINGER_M / 2,
      STRINGER_M * 2,
      true,
    );
    if (stringer !== null) out.push(stringer);
  }
}

/** Its way up: a ladder from the floor, or stairs coming down to it. */
function upOf(walk: WalkDrawn, out: WalkBox[]) {
  const up = walk.up;
  if (up === null || up.downM <= 0) return;
  if (up.stairs === null) ladderOf(up, out);
  else stairsOf(up, up.stairs, walk, out);
}

/** Every box of one walkway. */
export function walkBoxesOf(walk: WalkDrawn): WalkBox[] {
  const out: WalkBox[] = [];
  const points = walk.line.map(scene);
  points.slice(1).forEach((b, i) => {
    const a = points[i] as Vector3;
    surfaceOf(walk, a, b, out);
    stringersOf(walk, a, b, out);
    railsOf(walk, a, b, i === 0, i === points.length - 2, out);
  });
  for (const { at, downM } of walk.posts) {
    const top = scene(at).add(new Vector3(0, -DECK_M.grating, 0));
    if (downM > 0) out.push(post(top.clone().add(new Vector3(0, -downM, 0)), downM, POST_M, true));
    else out.push(post(top.clone().add(new Vector3(0, -BRACKET_M, 0)), BRACKET_M, POST_M, true));
  }
  upOf(walk, out);
  return out;
}

import { MM_PER_M } from '../format/measurement';
import { type LegEnd, type PartId, rafterLongOf, type SteelBolt, type SteelSize } from './steel';
import { boltMadeOf, castBoltMadeOf, cleatPathsOf } from './steel-bolt-fit';
import { CAST_FEET } from './steel-list-feet';
import {
  cross3,
  flat3,
  legEndCode,
  placeOn,
  plus3,
  raised3,
  type SteelNote,
  type SteelPieces,
  sizeB,
  sizeH,
  times3,
  UP,
  type V3,
} from './steel-maker';
import { type LegCleat, legCleatOf } from './steel-maker-cleat';
import { engineerDraws, joinAt } from './steel-maker-fasten';
import { floorAt } from './steel-maker-floor';
import { boltFor, footFor, sizeFor } from './steel-maker-hand';
import { barCuts, joinSpots } from './steel-maker-joins';
import { capOn, footAnchors, raisedOver, stubUnder } from './steel-maker-leg-foot';
import {
  barAt,
  barEndOf,
  barOver,
  barWayOf,
  footPlace,
  fromRidge,
  legOpenOf,
  ownLegs,
  type RunLine,
  rafterOpenOf,
  slideOf,
} from './steel-maker-leg-place';
import { type FrameRun, placeOf } from './steel-maker-run';

/**
 * One leg line of a tilted frame: its rafter, joined where it is longer than a bar; its
 * legs, each from the floor under its own foot up under the rafter, as many along the rafter as keep
 * its spans; each foot's plate, block, anchors, and the cleat plate and bolts of leg to rafter
 * (`legCleatOf`). A leg stands turned web to web with its rafter, so the cleat plate lies flat on the
 * backs of both, and its braces along the row meet its two closed faces; a sideways row's legs stand the
 * same way, across their long bars (`legOpenOf`).
 */

/** A leg as the braces and the feet read it. */
export interface LegMade {
  readonly end: LegEnd;
  readonly mid: number;
  readonly s: number;
  /** The floor under its foot, its own lower end and its top: its top stands under the rafter. */
  readonly floor: V3;
  readonly base: V3;
  readonly top: V3;
  /** The rafter's top over the leg: a frame's height is measured to it, as the plan's rules read it. */
  readonly frameTop: V3;
  /** The highest a brace's or a knee's hole may meet the leg: two and a half bolts under its cleat's. */
  readonly clear: number;
  /** The cleat plate's lower edge, which a brace on the leg's back keeps clear of. */
  readonly plateLow: number;
  readonly bar: number;
  /** Its section: a brace's bolts go through it. */
  readonly size: SteelSize;
  /** The section of the bar over it. */
  readonly over: SteelSize;
}

/** A line as it was made: where it stands, and its legs front to back. */
export interface LineMade {
  readonly x: number;
  readonly id: PartId | null;
  readonly index: number;
  readonly legs: readonly LegMade[];
}

/**
 * The marks a bolt of leg to rafter carries in `side`: through the leg and its cleat, or through the
 * cleat and the rafter. The holes read it, so each bolt makes a hole only in the part it goes through.
 */
export const BOLT_IN_LEG = 0;
export const BOLT_IN_RAFTER = 1;
/** A tent's top leg, which holds the rafters of both its sides. */
const TOP = legEndCode('top');
/** A brace's hole keeps two and a half bolts under the cleat's lowest bolt in the leg (IS 800). */
const CLEAR_BOLTS = 2.5;

/** What a leg's top is made of: the joint's bolt, the leg's and the rafter's sections, the plate's thickness. */
interface LegTopGiven {
  readonly bolt: SteelBolt;
  readonly leg: SteelSize;
  readonly rafter: SteelSize;
  readonly thickMm: number;
}

/**
 * A leg's top: the cleat plate on the backs of the leg's and the rafter's webs, its `n` bolts through
 * the leg under the rafter and its `n` through the rafter's web on its middle line (`legCleatOf`); the
 * leg's top under the rafter. `head` is the rafter's middle line over the leg's middle. Each bolt is
 * as long as what it goes through: the plate and the leg's web — a tube's both walls, a crush sleeve
 * between — and the plate washer over the leg's slot; or the plate and the rafter's web.
 */
function legTop(
  pieces: SteelPieces,
  run: FrameRun,
  given: LegTopGiven,
  head: V3,
  at: { readonly line: number; readonly end: number; readonly notes: SteelNote[] },
) {
  const { bolt, leg, rafter, thickMm } = given;
  const slot = run.ask.frame.slots.legMm;
  const [, , rise] = barWayOf(run);
  const top = at.end === TOP ? run.legsAt.find(({ end }) => end === 'top') : undefined;
  const ridgeMm = top === undefined ? null : (top.s - barEndOf(run, rafter)) * MM_PER_M;
  const deep = { rafterMm: rafter.h, legDeepMm: leg.h, thickMm };
  const cleat = pieces.once(['leg_cleat', bolt, leg, rafter, thickMm, slot, rise, ridgeMm], () =>
    legCleatOf(bolt, slot, deep, rise, run.joints, ridgeMm),
  );
  const lowest = cleat.legDrops.at(-1) ?? cleat.topDrop;
  const clear = head[2] - lowest - (CLEAR_BOLTS * given.bolt.d) / MM_PER_M;
  const plateLow = head[2] - cleat.middle.drop - cleat.mm[1] / MM_PER_M / 2;
  const made = { top: raised3(head, -cleat.topDrop), clear, plateLow };
  // No flat plate lies on both a leg and a long bar across it: an engineer draws that joint.
  if (run.sideways) engineerDraws(at.notes, 'tilted');
  else cleatPlate(pieces, run, given, cleat, { head, line: at.line, end: at.end });
  return made;
}

/**
 * A leg's cleat plate on the backs of the leg's and the rafter's webs, and its bolts: through the
 * plate and the leg — a tube wall to wall, a crush sleeve between — with the plate washer over the
 * leg's slot; and through the plate and the rafter's web.
 */
function cleatPlate(
  pieces: SteelPieces,
  run: FrameRun,
  given: LegTopGiven,
  cleat: LegCleat,
  at: { readonly head: V3; readonly line: number; readonly end: number },
) {
  const way = barWayOf(run);
  const { joints } = run;
  const open = rafterOpenOf(run);
  const place = { line: at.line, end: at.end };
  // The bolts stand where the plate lies: on the leg's back, in the rafter web's plane.
  const face = plus3(at.head, times3(open, -sizeB(given.leg) / 2));
  const { bolt, leg, rafter, thickMm } = given;
  const { slots } = run.ask.frame;
  const { inLeg, inRafter, plate } = pieces.once(
    ['leg_plate', cleat, bolt, leg, rafter, thickMm, slots],
    () => {
      const paths = cleatPathsOf({ leg, rafter, plateMm: thickMm, slots });
      return {
        inLeg: pieces.boltKey(boltMadeOf(bolt, [paths.leg], 1, joints)),
        // A length a person chose before the two sides were apart is both sides' least, as it was then.
        inRafter: pieces.boltKey(boltMadeOf(bolt, [paths.rafter], 1, joints, rafterLongOf(bolt))),
        plate: pieces.plateKey({ mm: cleat.mm, holes: cleat.holes }),
      };
    },
  );
  for (const drop of cleat.legDrops)
    pieces.spot('bolt', raised3(face, -drop), open, way, {
      ...place,
      bolt: inLeg,
      side: BOLT_IN_LEG,
    });
  const ground = flat3(way);
  for (const { along, drop } of cleat.inRafter)
    pieces.spot('bolt', raised3(plus3(face, times3(ground, along)), -drop), open, way, {
      ...place,
      bolt: inRafter,
      side: BOLT_IN_RAFTER,
    });
  const thick = given.thickMm / MM_PER_M;
  const middle = raised3(plus3(face, times3(ground, cleat.middle.along)), -cleat.middle.drop);
  pieces.spot('leg_cleat', plus3(middle, times3(open, -thick / 2)), open, UP, {
    ...place,
    key: plate,
    long: cleat.mm[1] / MM_PER_M,
  });
}

/** A rafter, in pieces of one bar where it is longer than one, joined a fifth of a span from a leg. */
function rafter(
  pieces: SteelPieces,
  run: FrameRun,
  line: RunLine,
  index: number,
  notes: SteelNote[],
) {
  if (run.sideways) return;
  const { frame, hand } = run.ask;
  const size = barOver(run, line.id);
  const legs = run.legsAt.map(({ s }) => s);
  const end = barEndOf(run, size);
  const cuts = barCuts(run.sR0, end, joinSpots(legs, []), run.barM, [], [], run.least);
  const at = (s: number) => placeOn(run.table, line.x, s, barAt(run, size));
  const bolt = boltFor(frame, hand, 'bar_join', placeOf(line.id));
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [low, high] = [at(cuts[i] as number), at(cuts[i + 1] as number)];
    const [from, to] = fromRidge(run) ? [high, low] : [low, high];
    pieces.bar('rafter', size, from, to, run.table.n, index);
    if (i > 0)
      joinAt(pieces, run, notes, {
        size,
        at: at(cuts[i] as number),
        ways: [run.table.n, run.table.u],
        bolt,
        line: index,
      });
  }
}

/** One leg and its foot. */
function leg(
  pieces: SteelPieces,
  run: FrameRun,
  line: RunLine,
  index: number,
  place: { readonly s: number; readonly end: LegEnd; readonly mid: number },
  notes: SteelNote[],
): LegMade {
  const { frame, hand } = run.ask;
  const own = placeOf(line.id, place.end, place.end === 'middle' ? place.mid : undefined);
  const size = sizeFor(frame, hand, 'leg', own) ?? run.sizes.leg;
  const over = barOver(run, line.id);
  const head = footPlace(run, line.x, place.s, { leg: size, rafter: over });
  const floor: V3 = [head[0], head[1], floorAt(run.roof, run.table.deck, head[0], head[1])];
  const stub = stubUnder(run, floor);
  const footGiven = footFor(frame, hand, own);
  const foot = stub === null ? raisedOver(run.roof, footGiven) : capOn(run, footGiven);
  const lift = CAST_FEET.includes(foot.kind) ? foot.sizeMm[2] / MM_PER_M : 0;
  const plate = foot.plateMm[0] / MM_PER_M;
  const base = raised3(floor, lift + foot.plateMm[2] / MM_PER_M);
  const bolt = boltFor(frame, hand, 'leg_rafter', own);
  const end = legEndCode(place.end, place.mid);
  const at = { line: index, end };
  const thickMm = foot.plateMm[2];
  const given = { bolt, leg: size, rafter: over, thickMm };
  const { top, clear, plateLow } = legTop(pieces, run, given, head, { ...at, notes });
  // Its section's width runs the way it opens.
  const turned = cross3(UP, legOpenOf(run));
  const bar = pieces.bar('leg', size, base, top, turned, index, end);
  const frameTop = raised3(head, sizeH(over) / 2);
  const footKey = pieces.footKey(foot);
  pieces.spot('plate', raised3(floor, lift), UP, flat3(run.table.a), {
    ...at,
    key: footKey,
    long: plate,
  });
  if (lift > 0)
    pieces.spot(foot.kind === 'cap' ? 'cap' : 'block', floor, UP, flat3(run.table.a), {
      ...at,
      key: footKey,
      long: foot.sizeMm[0] / MM_PER_M,
    });
  // A cap's J-bolts are a block's: the leg's own where its foot is a block, else the pack's.
  const castGiven = CAST_FEET.includes(footGiven.kind);
  const anchor =
    foot.kind === 'cap' && !castGiven ? run.cap.jBolt : boltFor(frame, hand, 'anchor', own);
  // A J-bolt cast in a block or a cap takes a square washer over its wider hole.
  const fitted = CAST_FEET.includes(foot.kind) ? castBoltMadeOf(anchor, run.joints) : anchor;
  const where = { at: raised3(floor, lift), along: flat3(run.table.a), across: flat3(run.table.u) };
  const check = { roof: run.roof, joints: run.joints, ...run.anchorRule, notes };
  footAnchors(pieces, where, foot, anchor, { ...at, bolt: pieces.boltKey(fitted) }, check);
  if (stub !== null) notes.push({ kind: 'stub', line: index, end, thing: stub });
  const { s: along, mid } = place;
  return {
    ...{ end: place.end, mid, s: along, bar, size, over },
    ...{ floor, base, top, frameTop, clear, plateLow },
  };
}

/**
 * A line: its rafter and its legs. `bare` names the leg ends (`legEndCode`) a hand's beam carries
 * instead of a leg of their own. The second side of a tent stands on the first side's top legs,
 * where they share them (`onOneTop`).
 */
export function lineSteel(
  pieces: SteelPieces,
  run: FrameRun,
  line: RunLine,
  index: number,
  notes: SteelNote[],
  bare: ReadonlySet<number> = new Set(),
): LineMade {
  rafter(pieces, run, line, index, notes);
  const legs = ownLegs(run)
    .filter(({ end, mid }) => !bare.has(legEndCode(end, mid)))
    .map((place) => {
      const s = place.s + slideOf(line, place.end, place.mid);
      return leg(pieces, run, line, index, { ...place, s }, notes);
    });
  return { x: line.x, id: line.id, index, legs };
}

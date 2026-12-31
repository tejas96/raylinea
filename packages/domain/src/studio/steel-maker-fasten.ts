import type { SteelJointFacts } from '../format/steel-joint-facts';
import type { SteelBolt, SteelSize } from './steel';
import {
  type BoltPath,
  boltMadeOf,
  boltOnSaleMm,
  flatPly,
  isClosed,
  plyOf,
} from './steel-bolt-fit';
import type { BoltKey, SizeKey, SteelNote, SteelPieces, V3 } from './steel-maker';
import { boltFor } from './steel-maker-hand';
import type { SteelBand, SteelRowAsk } from './steel-maker-input';
import { cleatAngleOf, innerSleeveOf } from './steel-maker-joint-parts';
import type { FrameRun } from './steel-maker-run';

/**
 * How a frame's bars are fastened: a join of two pieces of a bar, a cleat's bolts, and a
 * bolt into a bar's top, each as long as what it goes through (`steel-bolt-fit.ts`).
 */

/** A joint no part of the steel makes: an engineer draws it, said once a table. */
export function engineerDraws(notes: SteelNote[], why: 'join' | 'cleat' | 'tilted') {
  if (!notes.some((one) => one.kind === 'engineer' && one.why === why))
    notes.push({ kind: 'engineer', why });
}

/** A join of two pieces of a bar: its section, its place, its ways (up, along), the joint's bolt, its line. */
interface Join {
  readonly size: SteelSize;
  readonly at: V3;
  readonly ways: readonly [V3, V3];
  readonly bolt: SteelBolt;
  readonly line?: number;
}

/**
 * Two pieces of a bar joined. An open section: a piece of the same section back to back on the webs,
 * its bolts through both. A closed tube: an inner sleeve, the pack's next smaller tube that slides
 * inside (`innerSleeveOf`), its bolts through the tube wall to wall, a crush sleeve in the inner
 * sleeve under each; where none slides in, no part is made and an engineer draws the join.
 */
export function joinAt(
  pieces: SteelPieces,
  run: Pick<FrameRun, 'joints' | 'sections'>,
  notes: SteelNote[],
  join: Join,
) {
  const { size, bolt } = join;
  const [up, along] = join.ways;
  const line = join.line === undefined ? {} : { line: join.line };
  if (!isClosed(size)) {
    const path = { plies: [flatPly(size.t), flatPly(size.t)] };
    const made = pieces.boltKey(boltMadeOf(bolt, [path], bolt.n, run.joints));
    pieces.spot('splice', join.at, up, along, { ...line, key: pieces.sizeKey(size), bolt: made });
    return;
  }
  const sleeve = innerSleeveOf(size, run.sections, run.joints);
  if (sleeve === null) {
    engineerDraws(notes, 'join');
    return;
  }
  const path = { plies: [{ mm: size.b, insideMm: sleeve.b - 2 * sleeve.t }] };
  const made = pieces.boltKey(boltMadeOf(bolt, [path], bolt.n, run.joints));
  pieces.spot('sleeve', join.at, up, along, { ...line, key: pieces.sizeKey(sleeve), bolt: made });
}

/**
 * A bolt into the top of a bar: a clamp's or one through a panel's own hole. On a closed tube it goes
 * through both walls, as much longer as the rest of the tube, a crush sleeve inside it.
 */
export function topBolt(
  given: SteelBolt,
  on: { readonly size: SteelSize; readonly joints: SteelJointFacts } | undefined,
  count: number,
) {
  if (on === undefined || !isClosed(on.size)) return given;
  const { size, joints } = on;
  const path: BoltPath = { plies: [{ mm: size.h, insideMm: size.h - 2 * size.t }] };
  return boltMadeOf(given, [path], count, joints, boltOnSaleMm(given.long + size.h - size.t));
}

/** What holds a band's panels at its clamps: the clamps' bolt, and the height of the frame they hold, mm (`null`: not known). */
export interface ClampHold {
  readonly bolt: BoltKey;
  readonly frameMm: number | null;
}

/**
 * A clamp's bolt: a person's as they set it, else the frame's as long as the panel's frame height and
 * `pastMm` (the clamp's top and the nut) take, where the panel names its height; through a closed tube,
 * `topBolt`'s.
 */
export function clampBoltOf(
  ask: Pick<SteelRowAsk, 'frame' | 'hand'>,
  { frameMm, pastMm }: { readonly frameMm: number | null; readonly pastMm: number },
  on?: { readonly size: SteelSize; readonly joints: SteelJointFacts },
): SteelBolt {
  const given = boltFor(ask.frame, ask.hand, 'clamp');
  const own = given === ask.frame.bolts.clamp && frameMm !== null;
  const sized = own ? { ...given, long: boltOnSaleMm(frameMm + pastMm) } : given;
  return topBolt(sized, on, sized.n);
}

/** The clamps of a band: their bolt (`clampBoltOf`), and the height of the frame they hold. */
export function clampOn(
  pieces: SteelPieces,
  ask: Pick<SteelRowAsk, 'frame' | 'hand'>,
  band: { readonly frame: Pick<SteelBand, 'frameMm'> | null; readonly pastMm: number },
  on?: { readonly size: SteelSize; readonly joints: SteelJointFacts },
): ClampHold {
  const frameMm = band.frame?.frameMm ?? null;
  const bolt = clampBoltOf(ask, { frameMm, pastMm: band.pastMm }, on);
  return { bolt: pieces.boltKey(bolt), frameMm };
}

/**
 * A cleat that holds a bar on another (`under`: a rafter's top, a tube wall to wall), cut from the
 * pack's angle that keeps its bolt on the held bar's middle line (`cleatAngleOf`), and its bolts: half
 * through the bar it stands on, half through the held bar (a purlin's web or a tube's sides) by the slot
 * a plate washer covers where `slot` (a purlin slides to meet the panel). `own`: that bar has its own
 * bolt in the cleat, as the end of a knee has, so only the bolts through the other are the cleat's.
 * `null`: no angle of the pack does, and an engineer draws the joint.
 */
export function cleatOf(
  pieces: SteelPieces,
  run: Pick<FrameRun, 'ask' | 'joints' | 'sections'>,
  given: SteelBolt,
  on: {
    readonly under: SteelSize;
    readonly held: SteelSize;
    readonly slot: boolean;
    readonly own?: 'under' | 'held';
  },
): { readonly key: SizeKey; readonly bolt: BoltKey; readonly angle: SteelSize } | null {
  const slot = on.slot ? run.ask.frame.slots.cleatMm : null;
  return pieces.once(['bar_cleat', given, on.under, on.held, slot, on.own], () => {
    const angle = cleatAngleOf(on.held, { d: given.d, slot }, run.sections, run.joints);
    if (angle === null) return null;
    const cleat = flatPly(angle.t);
    const seat: BoltPath = { plies: [cleat, plyOf(on.under, on.under.h)] };
    const holds: BoltPath = { plies: [cleat, plyOf(on.held, on.held.b)] };
    const held = slot === null ? holds : { ...holds, slot };
    // One path a bolt: the first half through the bar it stands on, the rest through the held bar.
    const seated = on.own === 'under' ? 0 : Math.ceil(given.n / 2);
    const holding = on.own === 'held' ? 0 : Math.max(seated === 0 ? 1 : 0, given.n >> 1);
    const paths = Array.from({ length: seated + holding }, (_, i) => (i < seated ? seat : held));
    const own = { ...given, n: paths.length };
    const bolt = pieces.boltKey(boltMadeOf(own, paths, own.n, run.joints));
    return { key: pieces.sizeKey(angle), bolt, angle };
  });
}

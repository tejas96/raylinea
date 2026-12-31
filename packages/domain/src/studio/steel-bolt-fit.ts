import { METAL_KG_M3, type SteelSection } from '../format/steel-facts';
import type { SteelJointFacts } from '../format/steel-joint-facts';
import type { SteelBolt } from './steel';

/**
 * How long a bolt is and what goes on it: its length from what it really goes through
 * — every ply, a closed tube wall to wall, a plate washer, its nut — the crush sleeve in each closed
 * tube it crosses, the square plate washer over a slot, the inner sleeve that joins two tubes, a
 * base plate's holes and a welded tube's vent. The maker, the parts list, the holes and the joint's
 * sheet all read these, so a bolt is never sized two ways.
 */

/** Bolt lengths on sale, mm: ISO 4014's and ISO 4017's usual lengths. */
export const BOLT_LONGS_MM = [
  16, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90, 100, 110, 120, 130, 140, 150, 160,
  180, 200, 220, 240, 260, 280, 300,
] as const;
/** Past the plies it holds, a bolt takes its nut, two round washers and a thread or two: its size and this. */
const BOLT_PAST_MM = 6;
/** A length past the longest on sale is cut to the next step of this, mm. */
const LONG_STEP_MM = 10;
/** The sections a bolt crosses wall, hollow and wall. */
const CLOSED: readonly string[] = ['square', 'box', 'pipe'];
/** A plate washer's side is cut to whole steps of this, mm. */
const WASHER_STEP_MM = 5;

/** A flat plate's sides, mm: its width, its length and its thickness. */
export type SteelPlateMm = readonly [number, number, number];

/** Whether a section is a closed tube: a bolt through it crosses both its walls. */
export const isClosed = (size: Pick<SteelSection, 'shape'>): boolean => CLOSED.includes(size.shape);

/** A hole is a bolt's width and its clearance: 1 mm up to M14, 2 mm to M24, then 3 mm (IS 800:2007, Table 19). */
export const holeMmOf = (bolt: { readonly d: number }): number =>
  bolt.d + (bolt.d <= 14 ? 1 : bolt.d <= 24 ? 2 : 3);

/** The bolt that a round hole is made for; `null`: none has a hole so wide. */
export function boltThrough(holeMm: number): number | null {
  for (let d = holeMm; d > 0; d--) if (holeMmOf({ d }) === holeMm) return d;
  return null;
}

/** One thing a bolt goes through: its thickness along the bolt, and a closed tube's inside (`null`: solid). */
export interface BoltPly {
  readonly mm: number;
  readonly insideMm: number | null;
}

/** A flat ply: a plate, a web, an angle's leg. */
export const flatPly = (mm: number): BoltPly => ({ mm, insideMm: null });

/** What a section is to a bolt that crosses `deepMm` of it: a closed tube whole, wall to wall; an open one its wall. */
export const plyOf = (size: Pick<SteelSection, 'shape' | 't'>, deepMm: number): BoltPly =>
  isClosed(size) ? { mm: deepMm, insideMm: deepMm - 2 * size.t } : flatPly(size.t);

/** One bolt's way through a joint: its plies, and the slot among them a plate washer covers. */
export interface BoltPath {
  readonly plies: readonly BoltPly[];
  readonly slot?: readonly [number, number];
}

/** The shortest a bolt of size `d` may be through these plies and a washer `washerMm` thick past them. */
export const boltLeastMm = (d: number, plies: readonly BoltPly[], washerMm = 0): number =>
  plies.reduce((sum, ply) => sum + ply.mm, 0) + washerMm + d + BOLT_PAST_MM;

/** The shortest length on sale at least this long. */
export const boltOnSaleMm = (mm: number): number =>
  BOLT_LONGS_MM.find((long) => long >= mm - 1e-9) ?? Math.ceil(mm / LONG_STEP_MM) * LONG_STEP_MM;

/** The square plate washer over a slot: its side, so it covers the slot wherever the bolt stands, and its thickness, mm. */
export function slotWasherOf(
  slot: readonly [number, number],
  joints: Pick<SteelJointFacts, 'slotWasher'>,
): readonly [number, number] {
  const [wide, long] = slot;
  const side = 2 * (long - wide / 2 + joints.slotWasher.pastMm);
  return [Math.ceil(side / WASHER_STEP_MM - 1e-9) * WASHER_STEP_MM, joints.slotWasher.thickMm];
}

/** The plate washer a path takes: over its slot; `null` with none. */
const washerOf = (path: BoltPath, joints: Pick<SteelJointFacts, 'slotWasher'>) =>
  path.slot === undefined ? null : slotWasherOf(path.slot, joints);

/** The least length a bolt of size `d` takes along a path, its plate washer counted. */
export const pathLeastMm = (
  d: number,
  path: BoltPath,
  joints: Pick<SteelJointFacts, 'slotWasher'>,
): number => boltLeastMm(d, path.plies, washerOf(path, joints)?.[1] ?? 0);

/**
 * The lengths a bolt of size `d` is offered in along a path: none too short for what it goes through —
 * a square tube of 50 mm starts at 80 mm. The length it has now stays in the list.
 */
export function boltLongsFor(
  d: number,
  path: BoltPath,
  now: number,
  joints: Pick<SteelJointFacts, 'slotWasher'>,
  count = 4,
): number[] {
  const least = pathLeastMm(d, path, joints);
  const fit = BOLT_LONGS_MM.filter((long) => long >= least - 1e-9).slice(0, count);
  return [...new Set([...fit, now])].sort((a, b) => a - b);
}

/**
 * What the bolts at one part take with them: a crush sleeve in each closed tube they cross, a square
 * plate washer under each nut on a slot (or over a cast J-bolt's wider hole), and the kilos of both.
 */
export interface BoltFit {
  /** Each crush sleeve's length, mm: the inside of the tube it stands in, cut down to the whole mm. */
  readonly sleevesMm: readonly number[];
  /** The square plate washers: side and thickness, mm, and how many. */
  readonly washer: { readonly mm: readonly [number, number]; readonly n: number } | null;
  /** The sleeves' and the washers' steel, kg. */
  readonly kg: number;
}

/** A cubic metre is this many cubic mm. */
const MM3_PER_M3 = 1e9;
const roundArea = (mm: number) => (Math.PI / 4) * mm * mm;

/** The kilos of a bolt's sleeves and washers: each sleeve a tube round the bolt, each washer a plate less its hole. */
function fitKgOf(
  d: number,
  fit: Omit<BoltFit, 'kg'>,
  joints: Pick<SteelJointFacts, 'crushWallMm'>,
) {
  const { boreMm, outMm } = crushSleeveOf(d, joints);
  const sleeves = fit.sleevesMm.reduce(
    (sum, mm) => sum + (roundArea(outMm) - roundArea(boreMm)) * mm,
    0,
  );
  const washers =
    fit.washer === null
      ? 0
      : fit.washer.n * (fit.washer.mm[0] ** 2 - roundArea(holeMmOf({ d }))) * fit.washer.mm[1];
  return ((sleeves + washers) * METAL_KG_M3.steel) / MM3_PER_M3;
}

/** A bolt as the maker fastened it at one part: its size, length, count, finish and torque, and its fit there. */
export interface SteelBoltMade extends SteelBolt, BoltFit {}

/**
 * The `count` bolts at one part, each along its own path (`paths` in turn, the last repeating): one
 * length, the longest any of them needs and never shorter than `least`; the crush sleeves and plate
 * washers they take. A person's other length of the joint (`rafterLong`) is not the made bolt's.
 */
export function boltMadeOf(
  given: SteelBolt,
  paths: readonly BoltPath[],
  count: number,
  joints: Pick<SteelJointFacts, 'slotWasher' | 'crushWallMm'>,
  least = given.long,
): SteelBoltMade {
  const each = Array.from({ length: count }, (_, i) => paths[Math.min(i, paths.length - 1)]);
  const used = each.filter((path): path is BoltPath => path !== undefined);
  const needs = used.map((path) => boltOnSaleMm(pathLeastMm(given.d, path, joints)));
  const slotted = used.filter((path) => path.slot !== undefined);
  const side = slotted[0] === undefined ? null : washerOf(slotted[0], joints);
  const fit = {
    sleevesMm: used.flatMap((path) =>
      path.plies.flatMap((ply) => (ply.insideMm === null ? [] : [Math.floor(ply.insideMm)])),
    ),
    washer: side === null ? null : { mm: side, n: slotted.length },
  };
  const { d, n, finish, torqueNm } = given;
  const long = Math.max(least, ...needs);
  return { d, long, n, finish, torqueNm, ...fit, kg: fitKgOf(d, fit, joints) };
}

/** A J-bolt cast in its block as made: one square washer over its wider hole in the base plate. */
export function castBoltMadeOf(
  bolt: SteelBolt,
  joints: Pick<SteelJointFacts, 'castBolt' | 'crushWallMm'>,
): SteelBoltMade {
  const fit = { sleevesMm: [], washer: { mm: joints.castBolt.washerMm, n: 1 } };
  const { d, long, n, finish, torqueNm } = bolt;
  return { d, long, n, finish, torqueNm, ...fit, kg: fitKgOf(d, fit, joints) };
}

/** A crush sleeve's own section round a bolt: its bore the bolt's hole, its outside, mm. */
export const crushSleeveOf = (
  d: number,
  joints: Pick<SteelJointFacts, 'crushWallMm'>,
): { readonly boreMm: number; readonly outMm: number } => {
  const boreMm = holeMmOf({ d });
  return { boreMm, outMm: boreMm + 2 * joints.crushWallMm };
};

/** The sections a frame's joints join, and its plate's thickness: what the joints' bolts go through. */
export interface JointParts {
  readonly leg: Pick<SteelSection, 'shape' | 'h' | 'b' | 't'>;
  readonly rafter: Pick<SteelSection, 'shape' | 'h' | 'b' | 't'>;
  readonly purlin: Pick<SteelSection, 'shape' | 'h' | 'b' | 't'>;
  readonly brace: Pick<SteelSection, 'shape' | 'h' | 'b' | 't'>;
  /** The cleat plate's thickness, the frame's plate class, mm. */
  readonly plateMm: number;
  readonly slots: {
    readonly legMm: readonly [number, number];
    readonly cleatMm: readonly [number, number];
  };
}

/**
 * A leg's cleat plate's bolts, by side: through the plate and the leg's back (a tube wall to wall)
 * and the plate washer over the leg's slot; or through the plate and the rafter's web.
 */
export const cleatPathsOf = (
  parts: Pick<JointParts, 'leg' | 'rafter' | 'plateMm' | 'slots'>,
): Readonly<Record<'leg' | 'rafter', BoltPath>> => ({
  leg: {
    plies: [flatPly(parts.plateMm), plyOf(parts.leg, parts.leg.b)],
    slot: parts.slots.legMm,
  },
  rafter: { plies: [flatPly(parts.plateMm), plyOf(parts.rafter, parts.rafter.b)] },
});

/**
 * The longest way one bolt of a joint goes through the frame's own sections: what its lengths on offer
 * start from. A clamp's or a panel's bolt goes into the purlin's top; an anchor, into the floor.
 */
export function jointPathOf(joint: string, parts: JointParts): BoltPath {
  const angle = flatPly(parts.brace.t);
  switch (joint) {
    case 'rafter_purlin':
      return { plies: [angle, plyOf(parts.rafter, parts.rafter.h)] };
    case 'brace':
      return { plies: [angle, plyOf(parts.leg, Math.max(parts.leg.h, parts.leg.b))] };
    case 'bar_join':
      return { plies: [plyOf(parts.purlin, parts.purlin.b), flatPly(parts.purlin.t)] };
    case 'clamp':
    case 'panel_bolt':
      return { plies: [plyOf(parts.purlin, parts.purlin.h)] };
    default:
      return { plies: [] };
  }
}

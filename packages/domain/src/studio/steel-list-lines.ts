import { MM_PER_M } from '../format/measurement';
import type { SteelFastened } from './steel-build';
import type { SteelSize } from './steel-frame';
import type { SteelList } from './steel-list';
import {
  NO_KEY,
  SPOT_LENGTHS,
  STEEL_SPOT_KINDS,
  type SteelMade,
  type SteelSpotKind,
} from './steel-maker';
import type { SteelAnswer } from './steel-maker-answer';
import { CLEAT_M, JOIN_PLATE_M } from './steel-maker-joins';
import {
  STEEL_PART_NAMES,
  type SteelBarKind,
  type SteelPartLine,
  type SteelPartName,
} from './steel-parts';
import { steelBoltName, steelSectionName } from './steel-section-name';

/**
 * The lines of what the steel takes: every count of the parts list, each part a line for each size it
 * comes in. Parts of the Structure step and the BOM read these same lines. No money: the price is the server's.
 */

const BY = ' × ';

/** Which line each bar stands on; the sag rods and the wind shield are counted in metres apart. */
export const BAR_PART: Readonly<Record<SteelBarKind, SteelPartName | null>> = {
  leg: 'leg',
  rafter: 'rafter',
  purlin: 'purlin',
  long: 'long',
  rail: 'rail',
  brace: 'brace',
  cross: 'cross',
  knee: 'knee',
  beam: 'beam',
  base: 'base',
  rod: null,
  shield: null,
  roof_rail: 'roof_rail',
  short_rail: 'short_rail',
  under_rail: 'under_rail',
  cable: 'cable',
  post: 'post',
};

/**
 * Which line each small part stands on. Plates, anchors, bolts, hanger bolts and the fixings of rails
 * on a sloped roof are counted by the list itself, each by its size; a clamp point with no rib is a
 * mark, not a part; no plate over a leg's lips is made any more.
 */
export const SPOT_PART: Readonly<Record<SteelSpotKind, SteelPartName | null>> = {
  plate: null,
  block: 'block',
  anchor: null,
  bolt: null,
  cleat: 'cleat',
  splice: 'joint_plate',
  mid: 'mid_clamp',
  end: 'end_clamp',
  panel_bolt: null,
  mat: 'mat',
  earth: 'earth',
  cap: 'cap',
  hook: 'hook',
  bracket: 'bracket',
  seam_clamp: 'seam_clamp',
  screw: null,
  roof_foot: 'roof_foot',
  flashing: 'flashing',
  tray: 'tray',
  lip_plate: null,
  hanger: null,
  line_anchor: 'line_anchor',
  no_rib: null,
  gutter: 'gutter',
  downpipe: 'downpipe',
  edge_flashing: 'edge_flashing',
  purlin_screw: null,
  j_hook: null,
  coach_screw: null,
  leg_cleat: 'leg_cleat',
  sleeve: 'sleeve',
  brace_bolt: null,
};

const sizeMm = (mm: readonly number[]) => mm.join(BY);

/** A square plate washer: its side, side and thickness, and the bolt it takes. */
export const washerSize = (one: SteelList['washers'][number]) =>
  `${[one.mm[0], one.mm[0], one.mm[1]].join(BY)}, M${one.d}`;

/** A crush sleeve: a tube by its outside and wall, cut to its length, round its bolt. */
export const sleeveSize = (one: SteelList['sleeves'][number]) =>
  `Ø${one.outMm}${BY}${(one.outMm - one.boreMm) / 2}, ${one.mm} mm, M${one.d}`;

/** Lines added by part and size, each with how many. */
function linesOf() {
  const out = new Map<string, SteelPartLine>();
  return {
    add(
      part: SteelPartName,
      size: string | null,
      n: number | null,
      unit: SteelPartLine['unit'] = null,
    ) {
      const key = `${part}|${size ?? ''}`;
      const had = out.get(key);
      const count = had === undefined || had.count === null || n === null ? n : had.count + n;
      out.set(key, { part, size, count, unit });
    },
    list: () => [...out.values()],
  };
}

/**
 * The section and the length of a part cut from a bar. Under an aluminium rail the maker knows no angle, only
 * the rail that its cleat holds: of that one the length alone is true.
 */
function cutSize(size: SteelSize | undefined, kind: 'cleat' | 'splice' | 'sleeve'): string | null {
  if (size === undefined) return null;
  const long = `${Math.round((kind === 'cleat' ? CLEAT_M : JOIN_PLATE_M) * MM_PER_M)} mm`;
  const rail = kind === 'cleat' && size.mat === 'aluminium';
  return rail ? long : `${steelSectionName(size)}, ${long}`;
}

/**
 * A small part's size: a cleat's angle and length, a splice plate's or an inner sleeve's section and
 * length, a leg's cleat plate's sides, a block's sides and concrete.
 */
function spotSize(
  made: SteelMade,
  key: number,
  kind: SteelSpotKind,
  concrete: string,
): string | null {
  if (kind === 'cleat' || kind === 'splice' || kind === 'sleeve') {
    return cutSize(made.sizes[key], kind);
  }
  if (kind === 'leg_cleat') {
    const plate = made.plates[key];
    return plate === undefined ? null : sizeMm(plate.mm);
  }
  if (kind === 'block' || kind === 'cap') {
    const foot = made.feet[key];
    return foot === undefined ? null : `${sizeMm(foot.sizeMm)}, ${concrete}`;
  }
  // An end clamp by the height of the panel's frame it holds.
  return kind === 'end' && key !== NO_KEY ? `${key} mm` : null;
}

/** An end clamp whose panel names no frame height stands on its own line, for the person to size. */
const partOf = (kind: SteelSpotKind, key: number, part: SteelPartName): SteelPartName =>
  kind === 'end' && key === NO_KEY ? 'end_clamp_any' : part;

/** The steel of every row: only that is what to buy. */
export type SteelAnswered = Extract<SteelAnswer, { scope: 'all' }>;
type Lines = ReturnType<typeof linesOf>;

/**
 * The bars by their section. Beams no source sizes (a pergola's) are cut from no section: they stand,
 * with their joints, as for the engineer to give.
 */
function madeLines({ made, list }: SteelAnswered, lines: Lines) {
  let sizedBeams = 0;
  for (const piece of list.pieces) {
    const part = BAR_PART[piece.kind];
    const size = made.sizes[piece.size];
    if (part !== null) lines.add(part, size === undefined ? null : steelSectionName(size), piece.n);
    if (part === 'beam') sizedBeams += piece.n;
  }
  if ((list.count.beam ?? 0) <= sizedBeams) return;
  lines.add('beam', null, null);
  lines.add('beam_joint', null, null);
}

/** Small parts by their size, as the list counts them by kind and key. */
function spotLines(made: SteelMade, spots: SteelList['spots'], concrete: string, lines: Lines) {
  for (const { kind, key, n } of spots) {
    const part = SPOT_LENGTHS.has(kind) ? null : SPOT_PART[kind];
    if (part !== null) lines.add(partOf(kind, key, part), spotSize(made, key, kind, concrete), n);
  }
}

/** The parts bought by the metre, and each maker's own parts as its typed table names them. */
function makerLines({ list }: SteelAnswered, lines: Lines) {
  for (const kind of STEEL_SPOT_KINDS) {
    const part = SPOT_PART[kind];
    const metres = list.metres[kind];
    if (part !== null && metres !== undefined) lines.add(part, null, metres, 'm');
  }
  for (const kit of list.kits) for (const one of kit.counts) lines.add('kit', one.name, one.n);
}

type Hanger = SteelList['fixings']['hangers'][number];

/** A hanger bolt as it is bought: into resin on concrete, into wood without. */
export const hangerPart = ({ resin }: Pick<Hanger, 'resin'>) =>
  resin ? ('hanger_resin' as const) : ('hanger' as const);
export const hangerSize = ({ dMm, longMm }: Pick<Hanger, 'dMm' | 'longMm'>): string =>
  steelBoltName({ d: dMm, long: longMm });

/**
 * Plates and the weld of each to its leg, the fixings of rails on a sloped roof and the seals under
 * them, hanger bolts, anchors, the casting plate, weights, bolts and what goes on them — near the sea
 * a nylon washer under each aluminium clamp on zinc steel — as the list counts them.
 */
function listedLines({ list }: SteelAnswered, said: PartsSaid, lines: Lines) {
  const { weld } = said;
  for (const plate of list.plates) lines.add('plate', sizeMm(plate.mm), plate.n);
  const plates = list.plates.reduce((sum, plate) => sum + plate.n, 0);
  lines.add('weld', weld, plates);
  for (const one of list.fixings.lines) lines.add(one.kind, one.name, one.n);
  for (const one of list.fixings.hangers) lines.add(hangerPart(one), hangerSize(one), one.n);
  lines.add('sealing_washer', null, list.fixings.washers);
  lines.add('epdm_pad', null, list.fixings.pads);
  for (const one of list.anchors)
    lines.add(one.cast ? 'j_bolt' : 'anchor', steelBoltName(one.bolt), one.n);
  lines.add('cast_plate', null, list.castPlates);
  for (const one of list.ballast)
    lines.add('ballast', one.kgEach === null ? null : `${one.kgEach} kg`, one.count);
  for (const one of list.bolts) lines.add('bolt', steelBoltName(one.bolt), one.n);
  for (const one of list.washers) lines.add('plate_washer', washerSize(one), one.n);
  for (const one of list.sleeves) lines.add('crush_sleeve', sleeveSize(one), one.n);
  if (said.nearSea === true) lines.add('nylon_washer', null, list.fixings.zincClamps);
}

/** The whole bars to buy by their section, and each piece longer than a bar at its own length. */
function buyLines({ made, list }: SteelAnswered, lines: Lines) {
  for (const section of list.sections) {
    const size = made.sizes[section.size];
    if (size !== undefined) lines.add('stock', steelSectionName(size), section.bars);
  }
  for (const one of list.over) {
    const size = made.sizes[one.size];
    if (size !== undefined) lines.add('over', `${steelSectionName(size)}, ${one.mm} mm`, one.n);
  }
}

/** The shield, clips and rods in metres and counts, and the civil quantities. */
function measuredLines({ list }: SteelAnswered, concrete: string, lines: Lines) {
  lines.add('shield', null, list.shield.m, 'm');
  lines.add('shield_screw', null, list.shield.screws);
  lines.add('clip', null, list.clips);
  if (list.rainSheets > 0) lines.add('rain_sheet', null, null);
  lines.add('rod', null, list.rodM, 'm');
  const { civil } = list;
  lines.add('concrete', concrete, civil.concreteM3, 'm³');
  lines.add('bonding', null, civil.bondingM2, 'm²');
  lines.add('grout', null, civil.groutL, 'L');
  lines.add('shuttering', null, civil.shutteringM2, 'm²');
  // A bar's cut is said in mm, as every cut of the steel is, in either unit.
  for (const { dMm, longMm, n } of civil.tieBars) lines.add('tie_bars', `Ø${dMm}, ${longMm} mm`, n);
}

/**
 * What Parts writes from the pack as it stands — the blocks' concrete and the base plate's weld — and
 * whether the sea is nearer than the pack's distance for a nylon washer (`seaWasherKm`), `null` while that
 * is not known.
 */
export interface PartsSaid {
  readonly concrete: string;
  readonly weld: string;
  readonly nearSea: boolean | null;
}

/** Every part the maker made, by its line. */
function partLines(answer: SteelAnswered, said: PartsSaid) {
  const { concrete } = said;
  const lines = linesOf();
  madeLines(answer, lines);
  spotLines(answer.made, answer.list.spots, concrete, lines);
  makerLines(answer, lines);
  listedLines(answer, said, lines);
  buyLines(answer, lines);
  measuredLines(answer, concrete, lines);
  return lines.list();
}

/** The lines of some small parts, by their part and size. */
export function spotPartsOf(
  made: SteelMade,
  spots: SteelList['spots'],
  concrete: string,
): readonly SteelPartLine[] {
  const lines = linesOf();
  spotLines(made, spots, concrete, lines);
  return lines.list();
}

/** The lines of what fastens one kind of bar: its cleats, joint plates and inner sleeves. */
export const steelFastenersOf = (
  { made, list }: SteelAnswered,
  holds: SteelFastened,
): readonly SteelPartLine[] =>
  // None of them is cast: no concrete is named.
  spotPartsOf(
    made,
    list.spots.filter((one) => one.holds === holds),
    '',
  );

const order = (part: SteelPartName) => STEEL_PART_NAMES.indexOf(part);

/**
 * Every line of Parts, in its order: a part with none (no shield on this job, no tied block) has no
 * line; a count not known yet keeps one. How it is built counts its steps from these same lines.
 */
export function steelPartLinesOf(answer: SteelAnswered, said: PartsSaid): readonly SteelPartLine[] {
  return partLines(answer, said)
    .filter((line) => line.count === null || line.count > 0)
    .sort((a, b) => order(a.part) - order(b.part) || (a.size ?? '').localeCompare(b.size ?? ''));
}

import { MM_PER_M } from '../format/measurement';
import type { SteelBolt, SteelFrame, SteelJoint } from './steel';
import type { SteelFastened } from './steel-build';
import { cutMmOf, type SteelCutPlan } from './steel-cuts';
import { spotsListed } from './steel-fastened';
import type { CleatSide } from './steel-foot';
import { steelVentsOf } from './steel-holes';
import { type JointTallies, jointBolts, jointsListed } from './steel-list-bolts';
import { feetOf, type SteelCivil, tally } from './steel-list-feet';
import { fixingsOf, type SteelFixings } from './steel-list-fixings';
import { barKg, spotKg } from './steel-list-kg';
import {
  barKindOf,
  barSizeKey,
  type SizeKey,
  SPOT_LENGTHS,
  SPOT_MARKS,
  STEEL_SPOT_KINDS,
  type SteelMade,
  type SteelRowMade,
  type SteelSpotKind,
  sizeAt,
  spotKindOf,
} from './steel-maker';
import { bandWideOf, type SteelMakerSite, type SteelRowAsk } from './steel-maker-input';
import { makerPartsOf, type SteelKit, steelKitsOf } from './steel-maker-kits';
import { STEEL_BAR_KINDS, type SteelBarKind } from './steel-parts';

export type { SteelCivil } from './steel-list-feet';
export { barKg, spotKg } from './steel-list-kg';

/**
 * What to buy for the steel: every part by its section and length, every bolt by its
 * size and length, plates, J-bolts and anchors, cleats and the legs' cleat plates, joint plates, clamps, the wind shield, cable
 * clips, earth points, and the civil quantities; the kilos of
 * whole bars, what the yard sells. No money: the device computes none.
 */

/** A cable clip each half metre of a band of panels, the most MNRE's 9.11 lets a cable hang between two. */
const CLIP_EVERY_M = 0.5;
/** Two screws hold the shield at each line: ours, confirm. */
const SHIELD_SCREWS_A_LINE = 2;

/** One section: metres, kilos, pieces, and the whole bars its cut plans buy with their kilos. */
export interface SteelListSection {
  readonly size: SizeKey;
  readonly m: number;
  readonly kg: number;
  readonly pieces: number;
  readonly bars: number;
  /** The whole bars' kilos, and the pieces longer than a bar at their own length. */
  readonly buyKg: number;
}

export interface SteelList {
  /** Each part by its section, cut length in mm and kind. */
  readonly pieces: readonly {
    readonly size: SizeKey;
    readonly mm: number;
    readonly kind: SteelBarKind;
    readonly n: number;
  }[];
  readonly sections: readonly SteelListSection[];
  /** Each small part by its kind and its key in the maker's lists; one that fastens bars, by the bar. */
  readonly spots: readonly {
    readonly kind: SteelSpotKind;
    readonly key: number;
    readonly holds: SteelFastened | null;
    readonly n: number;
  }[];
  /** Pieces longer than a stock bar gives: each bought on its own, at its length (the checker names them). */
  readonly over: readonly { readonly size: SizeKey; readonly mm: number; readonly n: number }[];
  /**
   * Each bolt by its joint, size, length and finish, a leg's by its side of the cleat plate, and one of a
   * part that fastens bars by the bar it holds (its sleeves and washers the same);
   * `sleeved`: through a closed tube, a crush sleeve on it.
   */
  readonly bolts: readonly {
    readonly bolt: SteelBolt;
    readonly joint: SteelJoint;
    readonly holds?: SteelFastened;
    readonly side?: CleatSide;
    readonly sleeved: boolean;
    readonly n: number;
  }[];
  /** Tube legs welded to their base plates: the vent and drain hole each takes before the zinc, mm. */
  readonly vents: readonly { readonly mm: number; readonly legs: number }[];
  /**
   * Crush sleeves, each round a bolt of size `d`, as long as the inside of the tube it stands in, mm:
   * a steel tube, its bore the bolt's hole and its outside.
   */
  readonly sleeves: readonly {
    readonly joint: SteelJoint;
    readonly holds?: SteelFastened;
    readonly d: number;
    readonly mm: number;
    readonly boreMm: number;
    readonly outMm: number;
    readonly n: number;
  }[];
  /** Square plate washers, side and thickness in mm: under a nut on a slot, over a cast J-bolt's hole. */
  readonly washers: readonly {
    readonly joint: SteelJoint;
    readonly holds?: SteelFastened;
    readonly d: number;
    readonly mm: readonly [number, number];
    readonly n: number;
  }[];
  /** Base plates by their sides, and whether they sit on J-bolts cast in a block or on anchors in the slab. */
  readonly plates: readonly {
    readonly mm: readonly [number, number, number];
    readonly cast: boolean;
    readonly n: number;
  }[];
  /** J-bolts cast in a block, and anchors in the slab. */
  readonly anchors: readonly {
    readonly bolt: SteelBolt;
    readonly cast: boolean;
    readonly n: number;
  }[];
  /** One wooden plate with the plate's four holes casts every J-bolt of a job. */
  readonly castPlates: number;
  /** The fixings of rails on a sloped roof by kind and size, and the seals under them. */
  readonly fixings: SteelFixings;
  /**
   * How many of each part there are, by kind: a mark is not a part, and a part bought by the metre
   * (a gutter, a down-pipe, an in-roof kit's edge strip) is in `metres` instead.
   */
  readonly count: Readonly<Partial<Record<SteelBarKind | SteelSpotKind, number>>>;
  /** The parts bought by the metre, by kind. */
  readonly metres: Readonly<Partial<Record<SteelSpotKind, number>>>;
  /** Each maker's own parts, counted from its typed table once a roof (`steelKitsOf`). */
  readonly kits: readonly SteelKit[];
  readonly shield: { readonly m: number; readonly screws: number };
  readonly rodM: number;
  readonly clips: number;
  /** The pergola tables that a sheet keeps dry: no source sizes it, so its engineer gives it. */
  readonly rainSheets: number;
  readonly civil: SteelCivil;
  /** Each weights frame's blocks as typed from a maker's table or the engineer; `null`: not typed yet. */
  readonly ballast: readonly {
    readonly frame: string;
    readonly kgEach: number | null;
    readonly count: number | null;
  }[];
  /**
   * Steel and aluminium as made; the small parts' steel; and what the yard sells: the whole steel bars
   * bought, the pieces longer than a bar at their own length, and the small parts.
   */
  readonly kg: {
    readonly steel: number;
    readonly aluminium: number;
    readonly small: number;
    readonly wholeBars: number;
  };
}

/** More than there are kinds of bar, and longer than any piece with a section, mm: a piece's key is one number. */
const KINDS = 64;
const PIECE_MM_MOST = 100_000;

/** Whether a kind of part is bought by the metre. */
const byMetre = (kind: SteelBarKind | SteelSpotKind): kind is SteelSpotKind =>
  (SPOT_LENGTHS as ReadonlySet<string>).has(kind);

/** How many of each kind one table holds, and the metres of the parts bought by the metre. */
function rowCounts(made: SteelMade, row: SteelRowMade) {
  const counts = new Map<SteelBarKind | SteelSpotKind, number>();
  const add = (kind: SteelBarKind | SteelSpotKind | null, n = 1) => {
    if (kind !== null) counts.set(kind, (counts.get(kind) ?? 0) + n);
  };
  for (let i = row.bars[0]; i < row.bars[1]; i++) add(barKindOf(made.bars.kind[i] as number));
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    const kind = spotKindOf(made.spots.kind[i] as number);
    if (kind === null || SPOT_MARKS.has(kind)) continue;
    add(kind, byMetre(kind) ? (made.spots.long[i] as number) : 1);
  }
  return (kind: SteelBarKind | SteelSpotKind) => counts.get(kind) ?? 0;
}

/** Every bar by its section and cut length, and each section's metres and kilos. */
function barsOf(made: SteelMade) {
  const pieces = tally<{ size: SizeKey; mm: number; kind: SteelBarKind }>();
  const sections = new Map<SizeKey, { m: number; kg: number; pieces: number }>();
  let shieldM = 0;
  let rodM = 0;
  for (let i = 0; i < made.bars.count; i++) {
    const kind = barKindOf(made.bars.kind[i] as number);
    const size = barSizeKey(made.bars, i);
    const long = made.bars.long[i] as number;
    if (kind === 'shield') shieldM += long;
    if (kind === 'rod') rodM += long;
    if (kind === null || sizeAt(made, size) === undefined) continue;
    const mm = cutMmOf(made, i);
    pieces.add((size * PIECE_MM_MOST + mm) * KINDS + (made.bars.kind[i] as number), {
      size,
      mm,
      kind,
    });
    const had = sections.get(size);
    if (had === undefined) sections.set(size, { m: mm / MM_PER_M, kg: barKg(made, i), pieces: 1 });
    else
      [had.m, had.kg, had.pieces] = [
        had.m + mm / MM_PER_M,
        had.kg + barKg(made, i),
        had.pieces + 1,
      ];
  }
  return { pieces: pieces.list(), sections, shieldM, rodM };
}

/** Each table's parts by kind, and the bolts its joints take. */
function rowsCounted(made: SteelMade, frames: readonly SteelFrame[], tallies: JointTallies) {
  const count: Partial<Record<SteelBarKind | SteelSpotKind, number>> = {};
  const metres: Partial<Record<SteelSpotKind, number>> = {};
  let shieldLines = 0;
  for (const row of made.rows) {
    const has = rowCounts(made, row);
    for (const kind of [...STEEL_BAR_KINDS, ...STEEL_SPOT_KINDS]) {
      if (has(kind) <= 0) continue;
      if (byMetre(kind)) metres[kind] = (metres[kind] ?? 0) + has(kind);
      else count[kind] = (count[kind] ?? 0) + has(kind);
    }
    if (has('shield') > 0) shieldLines += row.lines.length;
    const frame = frames.find((one) => one.id === row.frame);
    if (frame !== undefined) jointBolts(made, row, { frame }, tallies);
  }
  return { count, metres, shieldLines };
}

/** The whole bars each section's cut plans buy, the pieces longer than a bar, and their kilos. */
function buyOf(made: SteelMade, cuts: readonly SteelCutPlan[]) {
  const buy = new Map<SizeKey, { bars: number; kg: number }>();
  const over = tally<{ size: SizeKey; mm: number }>();
  for (const plan of cuts) {
    const kgM = sizeAt(made, plan.size)?.kgM ?? 0;
    const overM = plan.over.reduce((sum, mm) => sum + mm / MM_PER_M, 0);
    for (const mm of plan.over) over.add(`${plan.size}|${mm}`, { size: plan.size, mm });
    const had = buy.get(plan.size) ?? { bars: 0, kg: 0 };
    buy.set(plan.size, { bars: had.bars + plan.bars, kg: had.kg + (plan.buyM + overM) * kgM });
  }
  return { buy, over: over.list() };
}

/**
 * The cable clips of every band of every side of a table, on the rails. A maker's frame — a
 * rail-less bracket, a cable frame, an in-roof kit — carries no rail: its maker's table counts its clips.
 */
const clipsOf = (asks: readonly SteelRowAsk[]) =>
  asks
    .filter((ask) => makerPartsOf(ask.frame).length === 0)
    .flatMap((ask) => ask.sides.flatMap((side) => side.bands))
    .reduce((sum, band) => sum + Math.ceil(bandWideOf(band) / CLIP_EVERY_M - 1e-9), 0);

/** The steel's list. `cuts` are the cut plans of the same steel (`steelCutsOf`). */
export function steelListOf(
  made: SteelMade,
  frames: readonly SteelFrame[],
  cuts: readonly SteelCutPlan[],
  asks: readonly SteelRowAsk[],
  site: SteelMakerSite,
): SteelList {
  const tallies: JointTallies = { bolts: tally(), sleeves: tally(), washers: tally() };
  const { count, metres, shieldLines } = rowsCounted(made, frames, tallies);
  const bars = barsOf(made);
  const feet = feetOf(made);
  const jointLines = jointsListed(tallies, site.joints);
  const { buy, over } = buyOf(made, cuts);
  const sections = [...bars.sections].map(([size, one]) => ({
    size,
    ...one,
    bars: buy.get(size)?.bars ?? 0,
    buyKg: buy.get(size)?.kg ?? 0,
  }));
  const of = (mat: string) => sections.filter((one) => sizeAt(made, one.size)?.mat === mat);
  let small = 0;
  for (let i = 0; i < made.spots.count; i++) small += spotKg(made, i);
  return {
    pieces: bars.pieces,
    sections,
    spots: spotsListed(made),
    over,
    ...jointLines,
    vents: steelVentsOf(made, site.joints),
    ...feet,
    castPlates: feet.anchors.some((one) => one.cast) ? 1 : 0,
    fixings: fixingsOf(made, asks, site),
    count,
    metres,
    kits: steelKitsOf(asks, site),
    shield: { m: bars.shieldM, screws: shieldLines * SHIELD_SCREWS_A_LINE },
    rodM: bars.rodM,
    clips: clipsOf(asks),
    rainSheets: asks.filter(({ frame }) => frame.pergola?.rain === 'sheet').length,
    ballast: frames
      .filter(
        (frame) => frame.ready === 'weights' && made.rows.some((row) => row.frame === frame.id),
      )
      .map((frame) => ({
        frame: frame.id,
        kgEach: frame.ballast?.kgEach.value ?? null,
        count: frame.ballast?.count ?? null,
      })),
    kg: {
      steel: of('steel').reduce((q, one) => q + one.kg, 0) + small,
      aluminium: of('aluminium').reduce((q, one) => q + one.kg, 0),
      small,
      wholeBars: of('steel').reduce((q, one) => q + one.buyKg, 0) + small,
    },
  };
}

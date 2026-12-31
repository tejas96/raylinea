import { MM_PER_M } from '../format/measurement';
import type { BomGroupName, BomLeft, BomName, BomSpec, Spare } from './bom';
import { barsBought, coatOf } from './bom-bars';
import {
  BAG_SPARE,
  BLOCK_SPARE,
  BOLT_SPARE,
  type Counted,
  NO_SPARE,
  partNamed,
  SMALL_SPARE,
} from './bom-lines';
import type { StudioDocument } from './document';
import { between } from './roof-shape';
import { feetUnfixed } from './steel-list-fixings';
import { type PartsSaid, type SteelAnswered, steelPartLinesOf } from './steel-list-lines';
import type { SteelPartName } from './steel-parts';
import {
  WALK_PART_NAMES,
  WALK_PART_UNITS,
  type WalkCount,
  type WalkPartName,
} from './steel-walks-count';
import { walkPartWord } from './steel-walks-words';

/**
 * The steel of a BOM beside its bars (`bom-bars.ts`): every small part the steel list counts, the feet with
 * their concrete, the walkways, and the rails and lifelines of the Panels step.
 */

/** Bonding grout under a block, kilos a m²; and what one bag holds, kilos of it and litres under a plate: ours, confirm. */
const BONDING_KG_M2 = 11;
const BONDING_BAG_KG = 25;
const GROUT_BAG_L = 12;

interface Bought {
  readonly group: BomGroupName;
  readonly spare: Spare;
}
const mms = (spare: Spare): Bought => ({ group: 'mms', spare });
const SMALL = mms(SMALL_SPARE);
const EXACT = mms(NO_SPARE);

/**
 * How each line of the steel is bought; `null` for one this table does not buy: the bars and what the feet
 * take on the site are counted apart (`barsBought`, `civilBought`), a cable frame's anchor is in its maker's
 * parts, a weld is work, a block's concrete and shuttering are in the block, an earth point is the lug of
 * its wire, and a rain sheet is its engineer's to give (`left`).
 */
const BOUGHT: Readonly<Record<SteelPartName, Bought | null>> = {
  leg: null,
  rafter: null,
  purlin: null,
  long: null,
  rail: null,
  brace: null,
  cross: null,
  knee: null,
  beam: null,
  base: null,
  post: null,
  roof_rail: null,
  short_rail: null,
  under_rail: null,
  cable: null,
  leg_cleat: SMALL,
  cleat: SMALL,
  joint_plate: EXACT,
  sleeve: SMALL,
  beam_joint: null,
  kit: EXACT,
  stock: null,
  over: null,
  plate: EXACT,
  weld: null,
  block: { group: 'civil', spare: BLOCK_SPARE },
  ballast: null,
  cap: { group: 'civil', spare: BLOCK_SPARE },
  mat: SMALL,
  j_bolt: mms(BOLT_SPARE),
  anchor: mms(BOLT_SPARE),
  cast_plate: { group: 'civil', spare: NO_SPARE },
  roof_foot: SMALL,
  flashing: SMALL,
  hook: SMALL,
  bracket: SMALL,
  seam_clamp: SMALL,
  screw: SMALL,
  purlin_screw: SMALL,
  j_hook: SMALL,
  coach_screw: SMALL,
  sealing_washer: SMALL,
  epdm_pad: SMALL,
  hanger: SMALL,
  hanger_resin: SMALL,
  line_anchor: null,
  bolt: SMALL,
  plate_washer: SMALL,
  crush_sleeve: SMALL,
  mid_clamp: SMALL,
  end_clamp: SMALL,
  end_clamp_any: SMALL,
  nylon_washer: SMALL,
  shield: EXACT,
  shield_screw: SMALL,
  clip: SMALL,
  earth: null,
  rod: EXACT,
  edge_flashing: EXACT,
  tray: EXACT,
  gutter: EXACT,
  downpipe: EXACT,
  rain_sheet: null,
  concrete: null,
  bonding: null,
  grout: null,
  shuttering: null,
  tie_bars: null,
};

/** The small parts by the lines the Structure step reads. */
const smallBought = (answer: SteelAnswered, said: PartsSaid): readonly Counted[] =>
  steelPartLinesOf(answer, said).flatMap(({ part, size, count, unit }): Counted[] => {
    const bought = BOUGHT[part];
    if (bought === null || count === null) return [];
    return [
      {
        ...{ ...bought, part, name: { of: 'steel', part }, amount: count },
        spec: size === null ? null : { kind: 'size', size },
        unit: unit === 'm' ? 'm' : 'nos',
      },
    ];
  });

/** What the feet take on the site: the glue under a block, the grout under a plate, bars and weights. */
function civilBought({ list: { civil, ballast } }: SteelAnswered): readonly Counted[] {
  const tied = civil.tieBars.map(
    ({ dMm, longMm, n }): Counted => ({
      ...{ group: 'civil', part: 'tie_bars', rank: dMm, name: { of: 'steel', part: 'tie_bars' } },
      spec: { kind: 'size', size: `Ø${dMm} mm` },
      ...{ amount: (n * longMm) / MM_PER_M, unit: 'm' },
    }),
  );
  const weights = ballast.flatMap(({ kgEach, count }): Counted[] => {
    if (kgEach === null || count === null) return [];
    const spec: BomSpec = { kind: 'weight', kgEach };
    const name = { of: 'steel', part: 'ballast' } as const;
    return [{ group: 'civil', part: 'ballast', name, spec, amount: count, spare: BLOCK_SPARE }];
  });
  return [
    {
      ...{ group: 'civil', part: 'bonding_grout', name: partNamed('bonding_grout') },
      spec: { kind: 'bag', kg: BONDING_BAG_KG },
      amount: (civil.bondingM2 * BONDING_KG_M2) / BONDING_BAG_KG,
      ...{ spare: BAG_SPARE, unit: 'bags' },
    },
    {
      ...{ group: 'civil', part: 'plate_grout', name: partNamed('plate_grout') },
      ...{ amount: civil.groutL / GROUT_BAG_L, spare: BAG_SPARE, unit: 'bags' },
    },
    ...tied,
    ...weights,
  ];
}

/** Its length and its weight are figures of a walkway, not things to buy. */
const NOT_BOUGHT: ReadonlySet<WalkPartName> = new Set(['metres', 'kg']);

const walkNamed = (part: WalkPartName): BomName => ({ of: 'walkway', part: walkPartWord(part) });

/** The parts of all the walkways together. */
export const walksBought = (
  walks: readonly WalkCount[],
  screw: string | null,
): readonly Counted[] =>
  walks.flatMap((walk) =>
    WALK_PART_NAMES.filter((part) => !NOT_BOUGHT.has(part)).map(
      (part): Counted => ({
        ...{ group: 'mms', part: `walkway_${part}`, name: walkNamed(part) },
        spec: part === 'screws' && screw !== null ? { kind: 'size', size: screw } : null,
        ...{ amount: walk[part], unit: WALK_PART_UNITS[part] === 'm' ? 'm' : 'nos' },
      }),
    ),
  );

/** The safety rails and the lifelines of the Panels step, by the metre. */
export const linesBought = ({ panels }: Pick<StudioDocument, 'panels'>): readonly Counted[] =>
  (panels?.safety?.lines ?? []).map(({ kind, from, to }): Counted => {
    const part = kind === 'lifeline' ? 'lifeline' : 'safety_rail';
    return { group: 'mms', part, name: partNamed(part), amount: between(from, to), unit: 'm' };
  });

export interface SteelBought {
  readonly lines: readonly Counted[];
  readonly left: readonly BomLeft[];
}

/** The steel of a design as it is counted. */
export interface SteelAsk {
  readonly answer: SteelAnswered;
  readonly said: PartsSaid;
  /** The tables whose frame an engineer draws. */
  readonly byEngineer: number;
  /** The rows of panels with no steel, the rows of one table as one. */
  readonly bareRows: number;
}

/** All of the steel, and what of it no line counts. */
export function steelBought(
  { answer, said, byEngineer, bareRows }: SteelAsk,
  frames: NonNullable<StudioDocument['steel']>['frames'],
): SteelBought {
  const { ballast, fixings } = answer.list;
  const unweighed = ballast.filter(({ kgEach, count }) => kgEach === null || count === null);
  const noBeam = steelPartLinesOf(answer, said).some(
    ({ part, count }) => part === 'beam' && count === null,
  );
  // No source sizes the beams of a pergola, so its engineer does.
  const roofed = new Set(frames.flatMap(({ id, ready }) => (ready === 'pergola' ? [id] : [])));
  const pergolas = noBeam ? answer.made.rows.filter(({ frame }) => roofed.has(frame)).length : 0;
  return {
    lines: [
      ...barsBought(answer, coatOf(answer.made, frames)),
      ...smallBought(answer, said),
      ...civilBought(answer),
    ],
    left: [
      { kind: 'no_steel', count: bareRows },
      { kind: 'by_engineer', count: byEngineer + pergolas },
      { kind: 'no_weight', count: unweighed.reduce((sum, each) => sum + (each.count ?? 1), 0) },
      { kind: 'no_fixing', count: feetUnfixed(answer.made) },
      { kind: 'rain_sheet', count: answer.list.rainSheets },
      { kind: 'no_sea', count: said.nearSea === null ? fixings.zincClamps : 0 },
    ],
  };
}

import {
  boltDepthMm,
  concreteKgOf,
  type FootKind,
  MM_PER_M,
  PART_SCOPES,
  type SteelFloor,
  type SteelFoot,
  type SteelPick,
  type SteelStepEvent,
  type StructureFoot,
  steelAskStartsOf,
} from '@raylinea/domain';
import {
  barCodeOf,
  FOOT_SPOT_KINDS,
  placeKeyOf,
  ROOF_RAIL_BARS,
  type SteelMade,
  type SteelSpotKind,
  spotCodeOf,
  spotKindOf,
} from '@raylinea/domain/studio-kernel';
import { SPOT_JOINT } from './steel-joint-bolts';
import { steelRowAt } from './steel-number-of';
import { steelPartAt } from './steel-pick';
import { STEEL_FEET_CHOICES, type SteelFeetChoice } from './steel-rows-moves-view';
import { type RowsSource, scopeOf, scopesOn } from './steel-rows-of';
import type { SteelFeetView } from './steel-rows-view';

/**
 * What the sheets of a joint and of a leg's feet show (`T-M05-005`): each
 * read off the steel the maker made at the part picked, so they say what stands there now.
 */

/** A joint's sheet never opens on a part that joins two bars: its bolts are the joint's own. */
const NO_SHEET: ReadonlySet<SteelSpotKind> = new Set(['splice', 'sleeve']);
/** The small parts whose sheet is the feet: what a leg stands on. */
const FOOT_SPOTS: ReadonlySet<SteelSpotKind> = new Set(FOOT_SPOT_KINDS);
const PERCENT = 100;
/** Which sheet a picked small part opens: its joint's bolts, or its leg's feet; `null`: its own pill. */
export function spotSheetOf(pick: SteelPick): 'joint' | 'feet' | null {
  if (pick.part !== 'spot') return null;
  const kind = spotKindOf(pick.kind);
  if (kind === null) return null;
  if (FOOT_SPOTS.has(kind)) return 'feet';
  return SPOT_JOINT[kind] !== undefined && !NO_SHEET.has(kind) ? 'joint' : null;
}

const LEG = barCodeOf('leg');

/** The foot a picked part stands on: a foot's own, else the one under its leg; with its row. */
function footAt(made: SteelMade, pick: SteelPick): SteelFoot | null {
  const at = steelPartAt(made, pick);
  const row = made.rows[pick.row];
  if (at === null || row === undefined) return null;
  const { spots } = made;
  const own = (i: number) => FOOT_SPOTS.has(spotKindOf(spots.kind[i] as number) ?? 'bolt');
  if (pick.part === 'spot') return own(at) ? (made.feet[spots.key[at] as number] ?? null) : null;
  if (made.bars.kind[at] !== LEG) return null;
  const place = placeKeyOf(made.bars, at);
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    if (own(i) && placeKeyOf(spots, i) === place) return made.feet[spots.key[i] as number] ?? null;
  }
  return null;
}

/** A block's concrete, in m³, from its sides in mm. */
const blockM3 = (mm: readonly number[]) =>
  ((mm[0] ?? 0) * (mm[1] ?? 0) * (mm[2] ?? 0)) / MM_PER_M ** 3;

/** How many feet of a kind the steel stands on, and the blocks' (or caps') weight on the roof. */
function countOf(made: SteelMade, kind: FootKind) {
  const blocks = new Set([spotCodeOf('block'), spotCodeOf('cap')]);
  const plate = spotCodeOf('plate');
  let feet = 0;
  let m3 = 0;
  for (let i = 0; i < made.spots.count; i++) {
    const code = made.spots.kind[i] as number;
    const foot = made.feet[made.spots.key[i] as number];
    if (foot === undefined || foot.kind !== kind || (!blocks.has(code) && code !== plate)) continue;
    if (code === plate && kind !== 'bolt') continue;
    feet += 1;
    const long = made.spots.long[i] as number;
    if (blocks.has(code))
      m3 += blockM3([long > 0 ? long * MM_PER_M : foot.sizeMm[0], foot.sizeMm[1], foot.sizeMm[2]]);
  }
  // Summed as m³ and weighed once, as the card's blocks note weighs them: one figure in both.
  return { feet, kg: kind === 'bolt' ? null : concreteKgOf(m3) };
}

/** The column stub under a cap: its sides as the floor says them, and the start; `null`: no cap. */
const stubOf = (
  foot: SteelFoot,
  floor: SteelFloor | undefined,
  startMm: number,
): SteelFeetView['stub'] =>
  foot.kind === 'cap'
    ? { sides: [floor?.stubLongMm?.value ?? null, floor?.stubWideMm?.value ?? null], startMm }
    : null;

/** What a leg stands on, and on bolts the slab. */
export function feetOf(
  { document, made, facts }: RowsSource,
  foot: StructureFoot | null,
  start: Pick<SteelFeetView, 'tied' | 'storm'>,
): SteelFeetView | null {
  if (foot?.kind !== 'feet' || made === null || document === null) return null;
  const now = footAt(made, foot.pick);
  const at = steelRowAt(document, made, foot.pick.row);
  const roof = document.panels?.rows.find((row) => row.id === at?.own.row)?.on;
  if (now === null || roof === undefined) return null;
  const onSlab = (STEEL_FEET_CHOICES as readonly string[]).includes(now.kind);
  const floor = document.steel?.floors.find((one) => one.on === roof && one.side === undefined);
  const starts = steelAskStartsOf(facts, null);
  const startMm = starts.slabMm;
  const slabMm = floor?.slabMm?.value ?? null;
  const share = facts.foot.slabDepthShare;
  return {
    kind: now.kind,
    choices: onSlab ? STEEL_FEET_CHOICES : [],
    blocks: facts.foot.blocksMm.map((mm) => ({
      mm,
      kg: concreteKgOf(blockM3(mm)),
      on: now.kind !== 'bolt' && mm.every((side, i) => side === now.sizeMm[i]),
    })),
    tiedBars: now.bars?.n ?? facts.foot.tiedBars.n,
    slab:
      now.kind === 'bolt'
        ? {
            mm: slabMm,
            startMm,
            has: floor?.slabHas ?? null,
            depthMm: boltDepthMm(now.anchorMm, slabMm ?? startMm, share),
            anchorMm: now.anchorMm,
            sharePct: Math.round(share * PERCENT),
          }
        : null,
    stub: stubOf(now, floor, starts.stubMm),
    aboveSoilMm: now.kind === 'raised' ? (now.aboveSoilMm ?? null) : null,
    roof,
    count: {
      ...countOf(made, now.kind),
      longerM: now.kind === 'bolt' ? (facts.foot.block.sizeMm[2] ?? 0) / MM_PER_M : 0,
    },
    ...start,
    scope: scopeOf(
      document,
      scopesOn(made, foot.pick.row, PART_SCOPES),
      foot.scope,
      (hand) => hand.feet !== undefined,
    ),
  };
}

/** The foot a choice makes, from the foot there now: a block of a size, tied, or bolts on a plate. */
export function footChosen(
  facts: RowsSource['facts'],
  now: SteelFoot,
  choice: SteelFeetChoice,
  blockMm?: readonly [number, number, number],
): SteelFoot {
  const sizeMm = blockMm ?? (now.kind === 'bolt' ? facts.foot.block.sizeMm : now.sizeMm);
  if (choice === 'bolt') {
    const { plateMm, anchor } = facts.foot.bolt;
    return { kind: 'bolt', sizeMm: plateMm, anchorMm: anchor.long, plateMm: now.plateMm };
  }
  const block = { kind: choice, sizeMm, anchorMm: facts.bolts.anchor.long, plateMm: now.plateMm };
  return choice === 'tied' ? { ...block, bars: now.bars ?? facts.foot.tiedBars } : block;
}

/** The foot standing under the part the feet sheet was opened on. */
export const footUnder = (made: SteelMade | null, foot: StructureFoot | null): SteelFoot | null =>
  made === null || foot?.kind !== 'feet' ? null : footAt(made, foot.pick);

/**
 * What a finger on a part opens: a small part of a joint its bolts, one under a leg its feet, a rail its
 * supports over its pill (`R14`), else its pill.
 */
export function steelPickEvent(pick: SteelPick): SteelStepEvent {
  if (pick.part === 'bar' && ROOF_RAIL_BARS.has(pick.kind))
    return { type: 'open_rails', pick, from: null };
  const sheet = spotSheetOf(pick);
  if (sheet === 'joint') return { type: 'open_joint', pick, fromPart: false };
  return sheet === 'feet'
    ? { type: 'open_feet', pick, fromPart: false }
    : { type: 'pick_part', pick };
}

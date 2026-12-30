import {
  concreteKgOf,
  footDrills,
  footReachOf,
  MM_PER_M,
  PART_SCOPES,
  type SteelFloor,
  type SteelFoot,
  type SteelPick,
  type SteelStepEvent,
  type StructureFoot,
  type StudioDocument,
  slabReachMostMm,
  slabUndrilled,
  steelAskStartsOf,
} from '@raylinea/domain';
import {
  barCodeOf,
  blockM3,
  FOOT_SPOT_KINDS,
  placeKeyOf,
  ROOF_RAIL_BARS,
  roofMaterialLike,
  type SteelAnswer,
  type SteelMade,
  type SteelRowMade,
  type SteelSpotKind,
  spotCodeOf,
  spotKindOf,
} from '@raylinea/domain/studio-kernel';
import { feetCountOf } from './steel-feet-count';
import { SPOT_JOINT } from './steel-joint-bolts';
import { steelRowAt } from './steel-number-of';
import { steelPartAt, steelPickOfSpot } from './steel-pick';
import { STEEL_FEET_CHOICES, type SteelFeetChoice } from './steel-rows-moves-view';
import { type RowsSource, scopeOf, scopesOn } from './steel-rows-of';
import type { SteelFeetView } from './steel-rows-view';

/**
 * What the sheets of a joint and of a leg's feet show: each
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

const BLOCK = spotCodeOf('block');

/**
 * Whether the block under a picked leg is one with the leg's beside it: blocks that would touch are cast
 * as the first of them, longer, and the others have none of their own.
 */
function blockShared(made: SteelMade, pick: SteelPick, foot: SteelFoot): boolean {
  const at = steelPartAt(made, pick);
  const row = made.rows[pick.row];
  if (at === null || row === undefined || (foot.kind !== 'block' && foot.kind !== 'tied'))
    return false;
  const { spots } = made;
  const place = placeKeyOf(pick.part === 'bar' ? made.bars : spots, at);
  for (let i = row.spots[0]; i < row.spots[1]; i++)
    if (spots.kind[i] === BLOCK && placeKeyOf(spots, i) === place)
      return Math.round((spots.long[i] as number) * MM_PER_M) > foot.sizeMm[0];
  return true;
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
  const under = document.roofs.find((one) => one.id === roof);
  if (now === null || roof === undefined || under === undefined) return null;
  const onSlab = (STEEL_FEET_CHOICES as readonly string[]).includes(now.kind);
  const floor = document.steel?.floors.find((one) => one.on === roof && one.side === undefined);
  const starts = steelAskStartsOf(facts, null);
  const startMm = starts.slabMm;
  const slabMm = floor?.slabMm?.value ?? null;
  const share = facts.foot.slabDepthShare;
  const reach = footReachOf(now);
  return {
    kind: now.kind,
    choices: onSlab ? STEEL_FEET_CHOICES : [],
    blocks: facts.foot.blocksMm.map((mm) => ({
      mm,
      kg: concreteKgOf(blockM3(mm)),
      on: now.kind !== 'bolt' && mm.every((side, i) => side === now.sizeMm[i]),
    })),
    shared: blockShared(made, foot.pick, now),
    tiedBars: now.bars?.n ?? facts.foot.tiedBars.n,
    slab:
      reach !== null
        ? {
            of: reach.of,
            mm: slabMm,
            startMm,
            has: floor?.slabHas ?? null,
            depthMm: reach.mm,
            mostMm: slabMm === null ? null : slabReachMostMm(slabMm, share),
            sharePct: Math.round(share * PERCENT),
          }
        : null,
    drills: footDrills(now.kind),
    undrilled: slabUndrilled(roofMaterialLike(under, document.steel?.floors), floor),
    stub: stubOf(now, floor, starts.stubMm),
    aboveSoilMm: now.kind === 'raised' ? (now.aboveSoilMm ?? null) : null,
    roof,
    count: {
      ...feetCountOf(made, now.kind),
      longerM: now.kind === 'bolt' ? (facts.foot.block.sizeMm[2] ?? 0) / MM_PER_M : 0,
    },
    ...start,
    scope: scopeOf(
      document,
      scopesOn(made, foot.pick.row, PART_SCOPES),
      foot.scope,
      (hand) => hand.feet !== undefined,
      made.rows[foot.pick.row]?.rows[0],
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

/** A table's feet that are drilled into its slab and stand on the feet's sheet, each with its kind. */
function drilledIn(made: SteelMade, table: SteelRowMade) {
  const out: { readonly kind: string; readonly pick: SteelPick }[] = [];
  for (let i = table.spots[0]; i < table.spots[1]; i++) {
    const kind = made.feet[made.spots.key[i] as number]?.kind;
    const pick = steelPickOfSpot(made, i);
    if (footDrills(kind) && spotSheetOf(pick) === 'feet') out.push({ kind, pick });
  }
  return out;
}

/**
 * The foot the sheet opens on for the feet that go into a slab with cables or hollows, and what it
 * reaches: every row; or this foot alone once only feet a hand set are left, as *All rows* keeps those.
 */
export function drilledPickOf(
  answer: SteelAnswer | null,
  document: StudioDocument | null,
): { readonly pick: SteelPick; readonly scope: 'all' | 'part' } | null {
  const steel = document?.steel;
  if (answer === null || steel === undefined) return null;
  const { made, faults } = answer;
  const drilled = faults.flatMap((fault) => {
    const table = fault.kind === 'slab_has' ? made.rows[fault.row] : undefined;
    if (table === undefined) return [];
    const own = steel.rows.find((row) => row.row === table.rows[0]);
    const frame = steel.frames.find((one) => one.id === own?.frame);
    return drilledIn(made, table).map(({ kind, pick }) => ({
      pick,
      framed: kind === frame?.foot.kind,
    }));
  });
  const [first] = drilled;
  const framed = drilled.find((one) => one.framed);
  if (first === undefined) return null;
  return framed === undefined
    ? { pick: first.pick, scope: 'part' }
    : { pick: framed.pick, scope: 'all' };
}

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

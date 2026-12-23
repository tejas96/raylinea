import {
  MAKER_PART_PER,
  type MakerPart,
  type MakerPartPer,
  type SteelFrame,
  type SteelFrameId,
} from './steel';
import { bandWideOf, type SteelRowAsk, type SteelSite } from './steel-maker-input';
import { kitBlocksOf } from './steel-maker-inroof';

/**
 * A maker's own parts, counted from its typed table: a rail-less bracket maker's bonding
 * and clips, a cable frame's system, an in-roof kit. Each part is counted by its unit — a panel, a row,
 * a metre of row, a metre of the block's top, side or bottom edge, a metre of the roof's edge, an
 * anchor, a roof — and rounded up once per roof: the part marked `anchor` first, then the parts counted
 * per anchor. A part the table does not hold is never counted, and the app never sizes one.
 */

/** The units a part is counted by, but the anchor, which the anchor part's own count gives. */
type KitUnit = Exclude<(typeof MAKER_PART_PER)[number], 'anchor'>;
/** How much of each unit a roof's rows of one frame hold. */
export type KitUnits = Readonly<Record<KitUnit, number>>;

const isKitUnit = (per: MakerPartPer): per is KitUnit =>
  per !== 'anchor' && (MAKER_PART_PER as readonly string[]).includes(per);

export interface KitCount {
  readonly name: string;
  readonly per: MakerPartPer;
  /** `null`: counted by a unit this build does not know, or per anchor with no anchor part. */
  readonly n: number | null;
}

/** The parts a frame's maker typed, by the frame's kind. */
export function makerPartsOf(frame: SteelFrame): readonly MakerPart[] {
  if (frame.ready === 'railless') return frame.railless?.parts ?? [];
  if (frame.ready === 'cable') return frame.cable?.parts ?? [];
  if (frame.ready === 'in_roof') return frame.inRoof?.parts ?? [];
  return [];
}

/** Up to the next whole one, a count that is whole to the float's own error staying as it is. */
const upTo = (n: number) => Math.ceil(n - 1e-9);

/** Each part of a table, counted on a roof's units: the anchor part first. */
export function kitCountsOf(
  parts: readonly MakerPart[],
  units: KitUnits,
): { readonly counts: readonly KitCount[]; readonly anchors: number | null } {
  const unitOf = (per: MakerPartPer): number | null => (isKitUnit(per) ? units[per] : null);
  const lead = parts.find((part) => part.anchor === true);
  const leadUnit = lead === undefined ? null : unitOf(lead.per);
  const anchors = lead === undefined || leadUnit === null ? null : upTo(lead.n * leadUnit);
  const counts = parts.map((part): KitCount => {
    if (part === lead) return { name: part.name, per: part.per, n: anchors };
    if (part.per === 'anchor')
      return {
        name: part.name,
        per: part.per,
        n: anchors === null ? null : upTo(part.n * anchors),
      };
    const unit = unitOf(part.per);
    return { name: part.name, per: part.per, n: unit === null ? null : upTo(part.n * unit) };
  });
  return { counts, anchors };
}

/**
 * The units of some tables on one roof. A block's top, sides and bottom are its outer edges: rows that
 * close one block on a side count their joints inside it as no edge (`kitBlocksOf`).
 */
export function kitUnitsOf(asks: readonly SteelRowAsk[], site: SteelSite, roof: number): KitUnits {
  const ring = site.roofs[roof]?.ring ?? [];
  const edge = ring.reduce((sum, a, i) => {
    const b = ring[(i + 1) % ring.length] ?? a;
    return sum + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }, 0);
  const units = {
    panel: 0,
    row: 0,
    row_m: 0,
    top_m: 0,
    side_m: 0,
    bottom_m: 0,
    edge_m: edge,
    roof: 1,
  };
  for (const ask of asks) {
    units.row += ask.rows.length;
    for (const band of ask.sides.flatMap((side) => side.bands)) {
      units.panel += band.filled.size;
      units.row_m += bandWideOf(band);
    }
  }
  for (const block of kitBlocksOf(asks).blocks) {
    units.top_m += block.x1 - block.x0;
    units.bottom_m += block.x1 - block.x0;
    units.side_m += 2 * (block.s1 - block.s0);
  }
  return units;
}

/** One roof's kit of one frame: its units and each part's count. */
export interface SteelKit {
  readonly roof: number;
  readonly frame: SteelFrameId;
  readonly units: KitUnits;
  readonly counts: readonly KitCount[];
  readonly anchors: number | null;
}

/** Every maker's kit of the tables, a roof and a frame at a time, in the order the tables come. */
export function steelKitsOf(asks: readonly SteelRowAsk[], site: SteelSite): SteelKit[] {
  const groups = new Map<string, SteelRowAsk[]>();
  for (const ask of asks) {
    if (makerPartsOf(ask.frame).length === 0) continue;
    const key = `${ask.roof}|${ask.frame.id}`;
    groups.set(key, [...(groups.get(key) ?? []), ask]);
  }
  return [...groups.values()].map((group) => {
    const first = group[0] as SteelRowAsk;
    const units = kitUnitsOf(group, site, first.roof);
    return {
      roof: first.roof,
      frame: first.frame.id,
      units,
      ...kitCountsOf(makerPartsOf(first.frame), units),
    };
  });
}

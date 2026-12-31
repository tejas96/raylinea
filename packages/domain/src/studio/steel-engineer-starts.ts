import type { StudioDocument } from './document';
import { roofMaterialLike, roofOnSlab } from './panel-holds';
import { panelsOf } from './panels-edit';
import type { SteelFrame, SteelHand, SteelOnLine } from './steel';
import { steelRowsStanding } from './steel-away';
import { floorOn } from './steel-card';
import { handSidesOf } from './steel-hand-side';
import { steelTablesOf } from './steel-tables';

/** The start values the engineer's list names: what came with a frame or a floor and is still in use somewhere. */

/** A start value of the product's own or the pack's that a person left as it came: ours, confirm. */
export const ENGINEER_STARTS = [
  'sizes',
  'spacing',
  'clamp',
  'blocks',
  'bolts',
  'braces',
  'zinc',
  'level',
  'coat',
  'soil',
] as const;
export type EngineerStart = (typeof ENGINEER_STARTS)[number];

/** The feet that are blocks cast on site, whose size is a start value. */
const BLOCKS: readonly string[] = ['block', 'tied', 'raised'];
/** The lists of a hand that take a start value's place. */
type HandedList = 'feet' | 'bolts';

/** Whether a hand gave a whole row its own: a change on one line leaves the start on every other. */
const rowHanded = (hand: SteelHand, key: HandedList | 'braces'): boolean =>
  handSidesOf(hand).every((side) => {
    if (key === 'braces') return typeof side.braces === 'string';
    const own: readonly SteelOnLine[] = side[key] ?? [];
    return own.some(({ line, end }) => line === undefined && end === undefined);
  });

/** Every value of a frame that came with it and still stands somewhere: the list's start values. */
export function startsOf(frames: readonly SteelFrame[], document: StudioDocument): EngineerStart[] {
  const steel = document.steel;
  const rows = steelRowsStanding(document);
  const system = (set: { readonly setBy: string } | null) => set !== null && set.setBy === 'system';
  const joined = steel === undefined ? null : steelTablesOf(document, steel).leadOf;
  const leading = rows.filter(({ row }) => joined?.has(row) !== true);
  const handed = (key: HandedList | 'braces') =>
    leading.length > 0 && leading.every(({ hand }) => hand !== undefined && rowHanded(hand, key));
  // A level floor and bare concrete are a slab's own starts: a sheet or tiled roof has neither.
  const onSteel = new Set(rows.map((row) => row.row));
  const steelRoofs = new Set(
    panelsOf(document).rows.flatMap((row) => (onSteel.has(row.id) ? [row.on] : [])),
  );
  const roofs = document.roofs.filter((roof) => steelRoofs.has(roof.id));
  const slabs = roofs
    .filter((roof) => roofOnSlab(roof, steel?.floors))
    .map((roof) => floorOn(document, roof.id));
  const has: Record<EngineerStart, boolean> = {
    sizes: frames.some((frame) => Object.values(frame.parts).some(system)),
    spacing: frames.some((frame) => system(frame.spanM)),
    clamp: frames.some((frame) => system(frame.clampShare)),
    blocks: !handed('feet') && frames.some((frame) => BLOCKS.includes(frame.foot.kind)),
    bolts: !handed('bolts'),
    braces: !handed('braces'),
    zinc: frames.some((frame) => frame.zincUm !== null),
    level: slabs.some((floor) => floor?.fallIn === undefined),
    coat: slabs.some((floor) => floor?.coat === undefined),
    soil: roofs.some(
      (roof) =>
        roofMaterialLike(roof, steel?.floors) === 'roof_garden' &&
        floorOn(document, roof.id)?.soilMm === undefined,
    ),
  };
  return frames.length === 0 ? [] : ENGINEER_STARTS.filter((start) => has[start]);
}

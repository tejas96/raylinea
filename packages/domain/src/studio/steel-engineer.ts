import type { StudioDocument } from './document';
import { roofMaterialLike, roofOnSlab } from './panel-holds';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import type { RoofMaterial } from './roof-material';
import type { SteelFrame, SteelFrameId, SteelLimits, SteelReady, StudioSteel } from './steel';
import { SOIL_START_MM, STUB_START_MM } from './steel-ask-starts';
import { steelRowsStanding } from './steel-away';
import { floorOn } from './steel-card';
import { frameOfRow } from './steel-edit-rows';
import type { EngineerLeg, EngineerNote, EngineerRod } from './steel-engineer-notes';
import { handSidesOf } from './steel-hand-side';
import { lowEdgeShort, takesShield } from './steel-made-by';
import type { SteelCardNote } from './steel-notes';
import { frameMaterialOf, rowsOnFrames } from './steel-own-frames';
import { type CardFrame, frameNamedBy, frameRaftersNamed, isOwnSizesSource } from './steel-ready';
import { steelTablesOf, tablesCount } from './steel-tables';

/**
 * The list an engineer checks: each line one fact and where it comes from — the
 * frames and the source of their sizes, every start value nobody changed, every note the maker raised,
 * the facts of the place, the weight on the feet. It judges nothing: never safe, never enough.
 * Nothing is signed, printed or sent from it.
 */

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
] as const;
export type EngineerStart = (typeof ENGINEER_STARTS)[number];

/**
 * A steel as its name is read, one shape for the bar, a line of the card and a frame of a list: the kind
 * of frame most of its rows stand on by their real legs (`frameNamedBy`), `null` with none; its rafters'
 * section mark where a hand gave the legs another kind than the frame's own (`frameRaftersNamed`:
 * "Slotted strut legs, RHS rafters"), `null` where it is all of one kind; the material of the roof most of
 * its rows stand on, which a rail frame is named by (`frameMaterialOf`).
 */
export interface SteelFrameNamed {
  readonly frame: CardFrame | null;
  readonly rafters: string | null;
  readonly material: RoofMaterial;
}

/**
 * A frame of the design as a list names it (`SteelFrameNamed`): its kind, its own name, its source and
 * limits.
 */
export interface EngineerFrame extends Pick<SteelFrameNamed, 'rafters' | 'material'> {
  readonly id: SteelFrameId;
  readonly ready: SteelReady;
  /** The company's name for it, where it came from or was kept as the company's. */
  readonly name: string | null;
  /** The kind it is named by: a frame on legs by its real legs (`frameNamedBy`). */
  readonly named: SteelReady;
  /** The company frame it came from or was kept as, by its row's id: drawn with *Saved*. */
  readonly own: string | null;
  /** What its source names: where *Keep this frame* starts. */
  readonly limits: SteelLimits;
  /** The rule its sizes are named by; `null` where they are the product's own. */
  readonly rule: string | null;
  /** The rows of the design on it. */
  readonly rows: number;
}

/** A frame of the design as a list names it, with the rows on it (`rowsOnFrames`). */
export const engineerFrameOf = (
  document: StudioDocument,
  steel: StudioSteel,
  frame: SteelFrame,
  counts: ReadonlyMap<SteelFrameId, number>,
): EngineerFrame => ({
  id: frame.id,
  ready: frame.ready,
  name: frame.name ?? null,
  named: frameNamedBy(frame),
  rafters: frameRaftersNamed(frame),
  material: frameMaterialOf(document, steel, [frame]),
  own: frame.own ?? null,
  limits: frame.limits,
  rule: isOwnSizesSource(frame.limits.source) ? null : frame.limits.source,
  rows: counts.get(frame.id) ?? 0,
});

export interface EngineerList {
  readonly frames: readonly EngineerFrame[];
  readonly starts: readonly EngineerStart[];
  /** The torque the pack's table gives the frame's main joint, Nm; `null`: the maker's value. */
  readonly torqueNm: number | null;
  readonly notes: readonly EngineerNote[];
}

/** What the list reads besides the design. */
export interface EngineerInput {
  /** The card's notes of the design's own steel, as the maker answered it. */
  readonly notes: readonly SteelCardNote[];
  /** The market asks a wind shield on this job (an Indian subsidy job). */
  readonly shieldAsked: boolean;
  /** The free height the market asks under a walk-under frame; `null`: none. */
  readonly walkUnderFreeM: number | null;
  /** The legs that stand on caps cast on column stubs, as the maker made them. */
  readonly caps: readonly EngineerLeg[];
  /** The legs' cleat plates as the maker made them, the bolts of one joint and their size; `null`: none. */
  readonly cleats: Omit<Extract<EngineerNote, { kind: 'cleats' }>, 'kind'> | null;
  /** The lightning rods put up with the panels. */
  readonly rods: readonly EngineerRod[];
  /** Wet soil on a roof garden, kilos on a square metre for each 10 cm of it (the pack's). */
  readonly soilKgM2Per10Cm: number;
  /**
   * The panel rows of each row of steel, in the order the step numbers them (from 1), as the maker
   * answered; empty before it has: the rows a note names by number (#42).
   */
  readonly tables: readonly (readonly string[])[];
}

/** The feet that are blocks cast on site, whose size is a start value. */
const BLOCKS: readonly string[] = ['block', 'tied', 'raised'];
/** Soil's kilos are given for each this many mm of it. */
const SOIL_PER_MM = 100;

/**
 * Wet soil's kilos on a square metre of a roof garden `mm` deep, at the pack's kilos for each 10 cm:
 * the one figure the card's tile and the engineer's list both say.
 */
export const soilKgM2Of = (mm: number, perKg: number): number => (mm / SOIL_PER_MM) * perKg;

/** Every value of a frame that came with it, nobody changed: the list's start values. */
function startsOf(frames: readonly SteelFrame[], document: StudioDocument): EngineerStart[] {
  const steel = document.steel;
  const rows = steelRowsStanding(document);
  const system = (set: { readonly setBy: string } | null) => set !== null && set.setBy === 'system';
  const handed = (key: 'sizes' | 'feet' | 'bolts' | 'braces') =>
    rows.some((row) => row.hand && handSidesOf(row.hand).some((side) => side[key] !== undefined));
  // A level floor and bare concrete are a slab's own starts: a sheet or tiled roof has neither.
  const onSteel = new Set(rows.map((row) => row.row));
  const steelRoofs = new Set(
    panelsOf(document).rows.flatMap((row) => (onSteel.has(row.id) ? [row.on] : [])),
  );
  const slabs = document.roofs
    .filter((roof) => steelRoofs.has(roof.id) && roofOnSlab(roof, steel?.floors))
    .map((roof) => floorOn(document, roof.id));
  const has: Record<EngineerStart, boolean> = {
    sizes: !handed('sizes') && frames.some((frame) => Object.values(frame.parts).some(system)),
    spacing: frames.some((frame) => system(frame.spanM)),
    clamp: frames.some((frame) => system(frame.clampShare)),
    blocks: !handed('feet') && frames.some((frame) => BLOCKS.includes(frame.foot.kind)),
    bolts: !handed('bolts'),
    braces: !handed('braces'),
    zinc: frames.some((frame) => frame.zincUm !== null),
    level: slabs.length > 0 && slabs.every((floor) => floor?.fallIn === undefined),
    coat: slabs.length > 0 && slabs.every((floor) => floor?.coat === undefined),
  };
  return frames.length === 0 ? [] : ENGINEER_STARTS.filter((start) => has[start]);
}

/** The notes the rows raise: low edges under the market's least, rows people walk under, no shield where one fits. */
function rowNotes(document: StudioDocument, input: EngineerInput): EngineerNote[] {
  const steel = document.steel;
  const onSteel = new Set((steel?.rows ?? []).map((row) => row.row));
  const rows = panelsOf(document).rows.filter((row) => onSteel.has(row.id));
  const frameOf = frameOfRow(document);
  const framed = rows.flatMap((row) => {
    const frame = frameOf(row.id);
    return frame === undefined ? [] : [{ row, frame }];
  });
  const hands = new Map((steel?.rows ?? []).map(({ row, hand }) => [row, hand]));
  const tables = steel === undefined ? null : steelTablesOf(document, steel);
  const lows = framed.filter(({ row, frame }) =>
    lowEdgeShort(row.hold, row.low.metres, frame.rules.lowEdgeM),
  );
  const low = lows.map(({ row }) => row);
  const least = Math.max(...lows.map(({ frame }) => frame.rules.lowEdgeM));
  const lowIds = new Set(low.map((row) => row.id));
  const named = input.tables.flatMap((table, at) =>
    table.some((row) => lowIds.has(row)) ? [at + 1] : [],
  );
  const under = rows.filter((row) => row.hold === 'walk_under');
  // A table's leading row holds its frame and every change of it.
  const unshielded = framed.filter(
    ({ row, frame }) =>
      tables?.leadOf.has(row.id) !== true &&
      takesShield(row.hold, frame.ready, row.form === 'tent') &&
      !(hands.get(row.id)?.shield ?? frame.shield),
  );
  const counted = (ids: readonly string[]) => (tables === null ? 0 : tablesCount(tables, ids));
  const idsOf = (some: readonly PanelRow[]) => some.map(({ id }) => id);
  return [
    ...(low.length > 0
      ? [{ kind: 'low_edge', rows: counted(idsOf(low)), leastM: least, named } as const]
      : []),
    ...(under.length > 0
      ? [{ kind: 'walk_under', rows: counted(idsOf(under)), freeM: input.walkUnderFreeM } as const]
      : []),
    ...(input.shieldAsked && unshielded.length > 0
      ? [{ kind: 'shield', rows: counted(unshielded.map(({ row }) => row.id)) } as const]
      : []),
  ];
}

/** Whether a frame, or a row's own feet, stand on raised blocks: on a roof garden. */
const raisedFeet = (frames: readonly SteelFrame[], document: StudioDocument): boolean =>
  frames.some((frame) => frame.foot.kind === 'raised') ||
  steelRowsStanding(document).some(
    ({ hand }) =>
      hand !== undefined &&
      handSidesOf(hand).some((side) => side.feet?.some((one) => one.foot.kind === 'raised')),
  );

/** The notes a frame's own kind raises: rail-less, a cable's pull, an in-roof kit, a pergola. */
function kindNotes(frames: readonly SteelFrame[], document: StudioDocument): EngineerNote[] {
  const notes: EngineerNote[] = [];
  const railless = frames.find((frame) => frame.railless !== undefined)?.railless;
  if (railless !== undefined) {
    const { sheetLeastMm, ribMostMm } = railless;
    notes.push({ kind: 'railless', sheetMm: sheetLeastMm.value, ribMm: ribMostMm.value });
  }
  const cable = frames.find((frame) => frame.cable !== undefined)?.cable;
  if (cable !== undefined) {
    const floors = document.steel?.floors ?? [];
    const anchor = floors.find((floor) => floor.cableAnchor !== undefined)?.cableAnchor;
    notes.push({ kind: 'cable', maker: cable.maker, anchor: anchor ?? null });
  }
  const inRoof = frames.find((frame) => frame.inRoof !== undefined)?.inRoof;
  if (inRoof !== undefined) notes.push({ kind: 'in_roof', maker: inRoof.maker });
  if (frames.some((frame) => frame.pergola !== undefined && frame.pergola.beams === null))
    notes.push({ kind: 'pergola' });
  if (frames.some((frame) => frame.hold === 'bolts')) notes.push({ kind: 'holes' });
  // Nothing of a raised block goes into the slab: its weight alone keeps the frame down.
  if (raisedFeet(frames, document)) notes.push({ kind: 'raised' });
  return notes;
}

/** The deepest wet soil on a roof garden the steel stands on; `null` with none. */
function soilNote(document: StudioDocument, input: EngineerInput): EngineerNote | null {
  const floors = document.steel?.floors;
  const onSteel = new Set(steelRowsStanding(document).map((row) => row.row));
  const roofs = new Set(
    panelsOf(document).rows.flatMap((row) => (onSteel.has(row.id) ? [row.on] : [])),
  );
  const soils = document.roofs
    .filter((roof) => roofs.has(roof.id) && roofMaterialLike(roof, floors) === 'roof_garden')
    .map((roof) => floorOn(document, roof.id)?.soilMm?.value ?? null);
  if (soils.length === 0) return null;
  const said = soils.every((mm) => mm !== null);
  const mm = Math.max(...soils.map((one) => one ?? SOIL_START_MM));
  const perKg = input.soilKgM2Per10Cm;
  return { kind: 'soil', mm, kgM2: soilKgM2Of(mm, perKg), perKg, said };
}

/** The caps on column stubs, with the stubs' sides a person gave on a floor, else the start. */
function capsNote(document: StudioDocument, legs: readonly EngineerLeg[]): EngineerNote | null {
  if (legs.length === 0) return null;
  const floor = (document.steel?.floors ?? []).find(
    (one) => one.stubLongMm !== undefined || one.stubWideMm !== undefined,
  );
  const long = floor?.stubLongMm?.value ?? STUB_START_MM;
  const wide = floor?.stubWideMm?.value ?? STUB_START_MM;
  return { kind: 'caps', legs, stubMm: [long, wide], said: floor !== undefined };
}

/** The notes of what stands round the steel: lightning rods, walkways, column-stub caps, a coat made good by others. */
function roundNotes(document: StudioDocument, input: EngineerInput): EngineerNote[] {
  const steel = document.steel;
  const walks = steel?.walks.length ?? 0;
  const soil = soilNote(document, input);
  const caps = capsNote(document, input.caps);
  const coated = (steel?.floors ?? []).filter(
    (floor) => floor.coat === 'waterproof' && floor.coatScope !== 'ours',
  );
  return [
    ...(input.cleats === null ? [] : [{ kind: 'cleats', ...input.cleats } as const]),
    ...(input.rods.length > 0 ? [{ kind: 'rods', rods: input.rods } as const] : []),
    ...(walks > 0 ? [{ kind: 'walks', count: walks } as const] : []),
    ...(caps === null ? [] : [caps]),
    ...(soil === null ? [] : [soil]),
    ...(coated.length > 0 ? [{ kind: 'coat_others', roofs: coated.length } as const] : []),
  ];
}

/** The list of the design's steel; empty with no steel chosen. */
export function engineerListOf(document: StudioDocument, input: EngineerInput): EngineerList {
  const steel = document.steel;
  if (steel === undefined || steel.rows.length === 0)
    return { frames: [], starts: [], torqueNm: null, notes: [] };
  const counts = rowsOnFrames(document);
  const used = steel.frames.filter((frame) => (counts.get(frame.id) ?? 0) > 0);
  const main = used[0];
  return {
    frames: used.map((frame) => engineerFrameOf(document, steel, frame, counts)),
    starts: startsOf(used, document),
    torqueNm: main?.bolts.rafter_purlin.torqueNm ?? main?.bolts.leg_rafter.torqueNm ?? null,
    notes: [
      ...input.notes,
      ...rowNotes(document, input),
      ...kindNotes(used, document),
      ...roundNotes(document, input),
    ],
  };
}

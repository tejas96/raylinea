import type { Roof, StudioDocument } from './document';
import { roofTakesPanels, rowsHeldWrong } from './panel-held';
import { roofMaterialLike } from './panel-holds';
import { isKnownHold, type KnownHold } from './panel-layout';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import type { RoofFacts } from './roof-levels';
import type { FootKind, SteelFrame, SteelRow, StudioSteel } from './steel';
import { steelAwayOf, steelRowsStanding } from './steel-away';
import { floorOn } from './steel-card';
import { footDrills, slabCabled, slabHangs, slabUndrilled } from './steel-floor-asks';
import { handSidesOf } from './steel-hand-side';
import type { SteelFrameId } from './steel-ids';
import { type SteelLookNote, steelNotesToLook } from './steel-notes';
import type { SteelGround } from './steel-ready';
import { readyFramesFor } from './steel-ready-roofs';
import { steelOf } from './steel-rows-framed';
import { steelTablesOf, tablesCount } from './steel-tables';

/**
 * What the design itself says is still to put right under steel that stands, with no maker asked: rows
 * held in a way their roof does not take, a frame whose weights are not given, rows with no steel. The
 * card's notes and the step's dot read it, so the dot says the same from every step.
 */

/** What a frame's feet stand on, on a roof of the design. */
export function steelGroundUnder(document: StudioDocument, roof: Roof): SteelGround {
  const material = roofMaterialLike(roof, document.steel?.floors);
  if (material === 'roof_garden') return 'garden';
  return slabUndrilled(material, floorOn(document, roof.id)) === null ? 'any' : 'undrilled';
}

/** Whether a roof takes a frame at all; `ReadyRoof.none` says why one does not. */
function takesFrame(document: StudioDocument, roof: Roof, facts: RoofFacts): boolean {
  if (!roofTakesPanels(roof, facts)) return false;
  const floor = floorOn(document, roof.id);
  const said = readyFramesFor(roof, panelsOf(document).rows, {
    ...{ roofFacts: facts, kinds: [], subsidy: false, makers: { cable: null, inRoof: null } },
    ...(floor && { floor }),
  });
  return said.none === null;
}

/** The roofs of the design that take a frame, by id. */
const roofsFramed = (document: StudioDocument, facts: RoofFacts): ReadonlySet<string> =>
  new Set(
    document.roofs.filter((roof) => takesFrame(document, roof, facts)).map((roof) => roof.id),
  );

/** The panel rows a steel holds nothing under. */
function rowsBare(document: StudioDocument, steel: StudioSteel) {
  const own = new Set(steel.rows.map((row) => row.row));
  return panelsOf(document).rows.filter((row) => !own.has(row.id));
}

/** How many rows a steel leaves bare as their roof takes no frame, or their hold is not known here. */
export function steelRowsNoFrame(
  document: StudioDocument,
  steel: StudioSteel,
  facts: RoofFacts,
): number {
  const framed = roofsFramed(document, facts);
  return rowsBare(document, steel).filter((row) => !framed.has(row.on) || !isKnownHold(row.hold))
    .length;
}

/** What the kilos of a steel leave out, as nobody gave it: weights, the beams of a pergola, or both. */
export type SteelUnweighed = 'weights' | 'beams' | 'both';

/** What stands of a steel with no kilos in its sum: a frame held by weights nobody gave, a pergola whose beams have no size. */
export function steelUnweighed(
  document: StudioDocument,
  steel: StudioSteel,
): SteelUnweighed | null {
  const waits = new Map<SteelFrameId, 'weights' | 'beams'>();
  for (const { id, ready, ballast, pergola } of steel.frames) {
    if (ready === 'weights' && ballast === null) waits.set(id, 'weights');
    if (pergola?.beams === null) waits.set(id, 'beams');
  }
  if (waits.size === 0) return null;
  const left = new Set(
    steelRowsStanding({ ...document, steel }).flatMap((row) => waits.get(row.frame) ?? []),
  );
  const [first = null] = left;
  return left.size > 1 ? 'both' : first;
}

/** The tables with rows held in a way their roof does not take, one note a hold. */
function holdNotes(
  document: StudioDocument,
  steel: StudioSteel,
  facts: RoofFacts,
): SteelLookNote[] {
  const standing = new Set(steelRowsStanding(document).map((row) => row.row));
  const wrong = new Map<KnownHold, PanelRow[]>();
  for (const row of rowsHeldWrong(document, facts)) {
    if (!standing.has(row.id)) continue;
    wrong.set(row.hold, [...(wrong.get(row.hold) ?? []), row]);
  }
  if (wrong.size === 0) return [];
  const framed = roofsFramed(document, facts);
  const tables = steelTablesOf(document, steel);
  return [...wrong].map(([hold, rows]) => {
    const roof = rows.find(({ on }) => framed.has(on))?.on;
    return {
      kind: 'hold',
      hold,
      rows: tablesCount(
        tables,
        rows.map(({ id }) => id),
      ),
      roof: roof ?? (rows[0] as PanelRow).on,
      fits: roof !== undefined,
    };
  });
}

/** What the design's own steel leaves to put right, each once; none before a steel is chosen. */
export function steelLooksOf(document: StudioDocument, facts: RoofFacts): readonly SteelLookNote[] {
  const steel = steelOf(document);
  if (steel === null) return [];
  const notes = holdNotes(document, steel, facts);
  const unweighed = steelUnweighed(document, steel);
  if (unweighed === 'weights' || unweighed === 'both') notes.push({ kind: 'weights' });
  const bare = rowsBare(document, steel).filter((row) => isKnownHold(row.hold));
  if (bare.length === 0) return notes;
  // A row new on a roof with steel takes that steel by itself: the step's own note names it.
  const fresh = new Set(steelAwayOf(document).fresh);
  const framed = roofsFramed(document, facts);
  const none = bare.filter((row) => !fresh.has(row.id) && framed.has(row.on));
  const [first] = none;
  if (first !== undefined) notes.push({ kind: 'no_steel', rows: none.length, roof: first.on });
  return notes;
}

/** The kinds of foot a row stands on: a hand's for the whole row takes the place of its frame's. */
function feetKindsOf(own: SteelRow, frame: SteelFrame): readonly FootKind[] {
  if (own.hand === undefined) return [frame.foot.kind];
  return handSidesOf(own.hand).flatMap(({ feet = [] }) => [
    ...(feet.some((one) => one.line === undefined) ? [] : [frame.foot.kind]),
    ...feet.map((one) => one.foot.kind),
  ]);
}

/**
 * The notes of feet that go into a slab with cables or hollows, as `drilledNotes` counts them: one of
 * legs, one of hanger bolts. Each table by its leading row, whose hand holds every change of it.
 */
function steelDrilled(document: StudioDocument, steel: StudioSteel): number {
  const cabled = new Map(
    document.roofs.flatMap((roof) => {
      const material = roofMaterialLike(roof, steel.floors);
      return slabCabled(material, floorOn(document, roof.id)) ? [[roof.id, material] as const] : [];
    }),
  );
  if (cabled.size === 0) return 0;
  const frames = new Map(steel.frames.map((frame) => [frame.id, frame]));
  const roofOf = new Map(panelsOf(document).rows.map((row) => [row.id, row.on]));
  const leads = new Set(steelTablesOf(document, steel).leads);
  const drilled = steel.rows.flatMap((own) => {
    const material = cabled.get(roofOf.get(own.row) ?? '');
    const frame = frames.get(own.frame);
    if (!leads.has(own.row) || material === undefined || frame === undefined) return [];
    const kinds = feetKindsOf(own, frame);
    if (kinds.includes('roof') && slabHangs(material)) return ['hangers'];
    return kinds.some(footDrills) ? ['legs'] : [];
  });
  return new Set(drilled).size;
}

/** How many notes of the design's steel keep the step from being done, while its maker is not asked. */
export function steelToLook(document: StudioDocument, facts: RoofFacts): number {
  const steel = steelOf(document);
  if (steel === null) return 0;
  return steelNotesToLook(steelLooksOf(document, facts)) + steelDrilled(document, steel);
}

import { MM_PER_M } from '../format/measurement';
import type { Roof, StudioDocument } from './document';
import { roofTakesPanels, rowsHeldWrong } from './panel-held';
import { roofMaterialLike } from './panel-holds';
import { isKnownHold, type KnownHold } from './panel-layout';
import { panelSizeOf } from './panel-rows';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import type { RoofFacts } from './roof-levels';
import type { FootKind, LegEnd, SteelFrame, SteelHand, SteelRow, StudioSteel } from './steel';
import { steelAwayOf, steelRowsStanding } from './steel-away';
import { floorOn } from './steel-card';
import { purlinsUnderTier } from './steel-edit-purlins';
import { footDrills, slabCabled, slabHangs, slabUndrilled } from './steel-floor-asks';
import { handSidesOf } from './steel-hand-side';
import type { SteelFrameId } from './steel-ids';
import { legEndsUp, legMiddlesOf, namesEnd, onOneTop } from './steel-leg-places';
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

/** A table with no maker asked: its frame, the row that leads it, and the rows joined to it. */
interface Table {
  readonly document: StudioDocument;
  readonly frame: SteelFrame;
  readonly row: PanelRow;
  readonly joined: readonly PanelRow[];
}

/** One row of a table on its back: its panels, and how deep they stand up it. */
function rowUp({ document, frame }: Table, row: PanelRow) {
  const spec = panelsOf(document).kinds.find((one) => one.id === row.kind)?.spec;
  const size = spec === undefined ? null : panelSizeOf(spec, row.way);
  if (spec === undefined || size === null) return null;
  const holesM = spec.holeSpacingMm == null ? null : spec.holeSpacingMm / MM_PER_M;
  const stepM = size.upM + row.gap.metres;
  return {
    size,
    deepM: row.up * stepM - row.gap.metres,
    /** Its purlins from its own low edge, as its frame lays them. */
    purlins: Array.from({ length: row.up }, (_, tier) =>
      purlinsUnderTier(frame, size, holesM, tier * stepM, frame.purlins),
    ).flat(),
  };
}

/** Whether a table is one row alone whose panels lie sideways: its bars and legs stand as the maker's `isSideways`. */
const laidSideways = ({ row, joined }: Table): boolean =>
  joined.length === 0 && row.way === 'sideways';

/**
 * How many middle legs a line of a table's side has, by the maker's own rule (`steel-leg-places.ts`): at
 * the most where some lines run under the front row alone.
 */
function middlesOf(table: Table, side: SteelHand): number {
  const { row, joined, frame } = table;
  const front = rowUp(table, row);
  if (front === null) return 0;
  // A row of the other way lies behind the front one; the rest stand beside it, no deeper.
  const behind = joined
    .filter(({ way }) => way !== row.way)
    .flatMap((each) => rowUp(table, each)?.purlins ?? [])
    .map((at) => front.deepM + row.gap.metres + at);
  const own = side.purlins?.map(({ at }) => at) ?? [...front.purlins, ...behind];
  const sideways = laidSideways(table);
  const ends = legEndsUp({
    purlins: own.sort((p, q) => p - q),
    deepM: front.deepM,
    upM: front.size.upM,
    sideways,
    ridgeM: onOneTop(row.form, sideways) ? front.deepM + row.gap.metres / 2 : null,
  });
  return legMiddlesOf(ends.front, ends.back, frame.rules.rafterSpanM);
}

/** Whether a hand gave every leg of one side of a table a foot of its own. */
function everyLegFooted(table: Table, side: SteelHand, far: boolean): boolean {
  const { feet = [], lines = [] } = side;
  if (feet.some((one) => one.line === undefined)) return true;
  // Where a tent's two sides share their top legs, the first side's feet hold them.
  const oneTop = onOneTop(table.row.form, laidSideways(table));
  const high: readonly LegEnd[] = !oneTop ? ['back'] : far ? [] : ['top'];
  const ends = [
    ...(['front', ...high] as const).map((end) => ({ end, mid: 0 })),
    ...Array.from({ length: middlesOf(table, side) }, (_, mid) => ({
      end: 'middle' as const,
      mid,
    })),
  ];
  return (
    lines.length > 0 &&
    lines.every(({ id }) =>
      ends.every(({ end, mid }) =>
        feet.some(
          (one) =>
            one.line === id &&
            (one.end === undefined || (namesEnd(one.end, end) && (one.mid ?? 0) === mid)),
        ),
      ),
    )
  );
}

/** The kinds of foot a table stands on: its frame's own, unless a hand gave each of its legs another. */
function feetKindsOf({ hand }: SteelRow, table: Table): readonly FootKind[] {
  const { kind } = table.frame.foot;
  if (hand === undefined) return [kind];
  return handSidesOf(hand).flatMap((side, i) => [
    ...(everyLegFooted(table, side, i === 1) ? [] : [kind]),
    ...(side.feet ?? []).map((one) => one.foot.kind),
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
  const { leads, joined } = steelTablesOf(document, steel);
  const rowOf = new Map(panelsOf(document).rows.map((row) => [row.id, row]));
  const drilled = steel.rows.flatMap((own) => {
    const row = rowOf.get(own.row);
    const material = cabled.get(row?.on ?? '');
    const frame = frames.get(own.frame);
    if (!leads.includes(own.row)) return [];
    if (row === undefined || material === undefined || frame === undefined) return [];
    const kinds = feetKindsOf(own, { document, frame, row, joined: joined.get(own.row) ?? [] });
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

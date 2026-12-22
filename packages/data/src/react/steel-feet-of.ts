import {
  type GroundBox,
  type ModelPoint,
  type ObjectKind,
  objectKindOf,
  objectsOf,
  STEEL_CLASH_SAID,
  type StudioDocument,
} from '@raylinea/domain';
import type { SteelAnswer } from '@raylinea/domain/studio-kernel';
import { legsOf } from './steel-legs-of';
import type {
  FeetThingNamed,
  SteelThingsMoved,
  SteelThingsStuck,
  SteelThingsView,
} from './steel-roofs-view';

/**
 * The legs of the design's own steel that met a thing on the floor (`T-M05-005`, `E01`, `E02`): the
 * lines moved off one, and the legs with no free place — counted leg by leg, the thing the first stands
 * on named by its kind, and where the camera looks and the thing's name stands.
 */

/** The ground the camera frames round a leg and what it stands on: a few metres each way. */
const AROUND_M = 2.5;

type Stuck = Extract<SteelAnswer['made']['rows'][number]['notes'][number], { kind: 'stuck' }>;
type Table = SteelAnswer['made']['rows'][number];

/** The box round a point, grown to hold a thing's own footprint. */
function boxAround(at: ModelPoint, reachM: number): GroundBox {
  const r = Math.max(AROUND_M, reachM);
  return { west: at.east - r, east: at.east + r, south: at.north - r, north: at.north + r };
}

/** At most this many things are named on the 3D: more names would hide the roof. */
const NAMED_MOST = 3;

/** The first things the legs stand on, each once, by its own id; a joint or an edge by what it is. */
function namesOf(
  answer: SteelAnswer,
  stuck: readonly { readonly table: Table; readonly note: Stuck }[],
  document: StudioDocument | null,
): SteelThingsStuck['names'] {
  const names = new Map<string, SteelThingsStuck['names'][number]>();
  for (const { table, note } of stuck) {
    if (names.size === NAMED_MOST) break;
    const thing = STEEL_CLASH_SAID[note.why];
    const key = note.thing ?? thing;
    if (names.has(key)) continue;
    const { at, named } = lookOf(answer, table, note, document);
    if (at !== null) names.set(key, { thing, named, at });
  }
  return [...names.values()];
}

/** Where a stuck leg looks: over the thing it stands on, by its top; else at the leg's foot. */
function lookOf(
  answer: SteelAnswer,
  table: Table,
  note: Stuck,
  document: StudioDocument | null,
): { look: SteelThingsStuck['look']; named: ObjectKind | null; at: ModelPoint | null } {
  const leg = legsOf(answer.made, table).find(
    (one) => one.line === note.line && one.end === note.end && one.side === (note.side ?? 0),
  );
  const thing =
    note.thing === undefined || document === null
      ? undefined
      : objectsOf(document).find((one) => one.id === note.thing);
  const named = thing === undefined ? null : objectKindOf(thing.kind);
  if (leg === undefined) return { look: null, named, at: null };
  const [east, north, up] = leg.floor;
  if (thing === undefined) {
    const at = { east, north, up };
    return { look: { box: boxAround(at, 0), upM: up }, named, at };
  }
  const at = { ...thing.at, up: up + thing.height.metres };
  const reach = Math.max(thing.width.metres, thing.depth.metres);
  const box = boxAround(at, reach);
  // The leg itself stays in the frame beside the thing.
  const held = {
    west: Math.min(box.west, east - 1),
    east: Math.max(box.east, east + 1),
    south: Math.min(box.south, north - 1),
    north: Math.max(box.north, north + 1),
  };
  return { look: { box: held, upM: up }, named, at };
}

/** Each thing the legs stand on, once, in their order: by its kind, and an object by its own kind. */
function thingsOf(notes: readonly Stuck[], document: StudioDocument | null): FeetThingNamed[] {
  const objects = new Map(document === null ? [] : objectsOf(document).map((one) => [one.id, one]));
  const seen = new Set<string>();
  const things: FeetThingNamed[] = [];
  for (const note of notes) {
    const object = note.thing === undefined ? undefined : objects.get(note.thing);
    const named = object === undefined ? null : objectKindOf(object.kind);
    const key = `${STEEL_CLASH_SAID[note.why]}|${named ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    things.push({ thing: STEEL_CLASH_SAID[note.why], named });
  }
  return things;
}

/** The legs of the design's own steel that met a thing: moved off it, or with no free place. */
export function steelFeetOf(
  answer: SteelAnswer | null,
  document: StudioDocument | null,
): SteelThingsView | null {
  const tables = answer?.made.rows ?? [];
  const notes = tables.flatMap((table) => table.notes.map((note) => ({ table, note })));
  const moved = notes.flatMap(({ note }) => (note.kind === 'moved' ? [note] : []));
  const stuck = notes.flatMap(({ table, note }) =>
    note.kind === 'stuck'
      ? [{ table, note, beam: note.line > 0 && note.line + 1 < table.lines.length }]
      : [],
  );
  const [firstMoved] = moved;
  const [firstStuck] = stuck;
  if (answer === null) return null;
  const first =
    firstStuck === undefined ? null : lookOf(answer, firstStuck.table, firstStuck.note, document);
  const movedOff: SteelThingsMoved | null =
    firstMoved === undefined
      ? null
      : {
          lines: moved.length,
          thing: STEEL_CLASH_SAID[firstMoved.why],
          byM: Math.abs(firstMoved.by),
        };
  const stuckOn: SteelThingsStuck | null =
    firstStuck === undefined || first === null
      ? null
      : {
          legs: stuck.reduce((sum, { note }) => sum + note.legs, 0),
          thing: STEEL_CLASH_SAID[firstStuck.note.why],
          also: thingsOf(
            stuck.map(({ note }) => note),
            document,
          ).slice(1),
          beam: firstStuck.beam,
          look: first.look,
          named: first.named,
          names: namesOf(answer, stuck, document),
        };
  if (movedOff !== null) return { moved: movedOff, stuck: stuckOn };
  return stuckOn === null ? null : { moved: null, stuck: stuckOn };
}

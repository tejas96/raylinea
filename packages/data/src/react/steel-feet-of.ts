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
import { rowNameOf } from './steel-number-of';
import type {
  FeetThingNamed,
  SteelThingsMoved,
  SteelThingsStuck,
  SteelThingsView,
} from './steel-roofs-view';

/**
 * The legs of the design's own steel that met a thing on the floor: the
 * lines moved off one, and the legs with no free place — counted leg by leg, the thing the first stands
 * on named by its kind, and where the camera looks and the thing's name stands.
 */

/** The ground the camera frames round a leg and what it stands on: a few metres each way. */
const AROUND_M = 2.5;

type Table = SteelAnswer['made']['rows'][number];
type StuckNote = Extract<Table['notes'][number], { kind: 'stuck' }>;

/** A leg with no free place, in its table: its line and side, and what its foot meets. */
interface Stuck {
  readonly table: Table;
  readonly line: number;
  readonly side: number;
  readonly foot: StuckNote['feet'][number];
}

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
  stuck: readonly Stuck[],
  document: StudioDocument | null,
): SteelThingsStuck['names'] {
  const names = new Map<string, SteelThingsStuck['names'][number]>();
  for (const leg of stuck) {
    if (names.size === NAMED_MOST) break;
    const thing = STEEL_CLASH_SAID[leg.foot.why];
    const key = leg.foot.thing ?? thing;
    if (names.has(key)) continue;
    const { at, named } = lookOf(answer, leg, document);
    if (at !== null) names.set(key, { thing, named, at });
  }
  return [...names.values()];
}

/** Where a stuck leg looks: over the thing it stands on, by its top; else at the leg's foot. */
function lookOf(
  answer: SteelAnswer,
  { table, line, side, foot }: Stuck,
  document: StudioDocument | null,
): { look: SteelThingsStuck['look']; named: ObjectKind | null; at: ModelPoint | null } {
  const leg = legsOf(answer.made, table).find(
    (one) => one.line === line && one.end === foot.end && one.side === side,
  );
  const thing =
    foot.thing === undefined || document === null
      ? undefined
      : objectsOf(document).find((one) => one.id === foot.thing);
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

/**
 * Each kind of thing the legs stand on, once, in their order: by its kind, and an object by its own kind
 * with how many of them there are; a joint, an edge or a walkway has no id to count by, and is one.
 */
function thingsOf(
  stuck: readonly Stuck[],
  document: StudioDocument | null,
): SteelThingsStuck['on'] {
  const objects = new Map(document === null ? [] : objectsOf(document).map((one) => [one.id, one]));
  const kinds = new Map<string, FeetThingNamed & { readonly ids: Set<string> }>();
  for (const { foot } of stuck) {
    const thing = STEEL_CLASH_SAID[foot.why];
    const object = foot.thing === undefined ? undefined : objects.get(foot.thing);
    const named = object === undefined ? null : objectKindOf(object.kind);
    const key = `${thing}|${named ?? ''}`;
    const kind = kinds.get(key) ?? { thing, named, ids: new Set<string>() };
    kind.ids.add(object?.id ?? key);
    kinds.set(key, kind);
  }
  return [...kinds.values()].map(({ thing, named, ids }) => ({ thing, named, count: ids.size }));
}

/** The legs of the design's own steel that met a thing: moved off it, or with no free place. */
export function steelFeetOf(
  answer: SteelAnswer | null,
  document: StudioDocument | null,
): SteelThingsView | null {
  const tables = answer?.made.rows ?? [];
  const notes = tables.flatMap((table) => table.notes.map((note) => ({ table, note })));
  const moved = notes.flatMap(({ note }) => (note.kind === 'moved' ? [note] : []));
  const stuck = notes.flatMap(({ table, note }): Stuck[] =>
    note.kind === 'stuck'
      ? note.feet.map((foot) => ({ table, line: note.line, side: note.side ?? 0, foot }))
      : [],
  );
  const [firstMoved] = moved;
  const [firstStuck] = stuck;
  if (answer === null) return null;
  const first = firstStuck === undefined ? null : lookOf(answer, firstStuck, document);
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
          legs: stuck.length,
          numbers: [...new Set(stuck.map(({ table }) => rowNameOf(table.index)))],
          row: firstStuck.table.rows[0] ?? null,
          on: thingsOf(stuck, document),
          beam: firstStuck.line > 0 && firstStuck.line + 1 < firstStuck.table.lines.length,
          look: first.look,
          names: namesOf(answer, stuck, document),
        };
  if (movedOff !== null) return { moved: movedOff, stuck: stuckOn };
  return stuckOn === null ? null : { moved: null, stuck: stuckOn };
}

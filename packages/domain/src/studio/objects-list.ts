import type { StudioDocument } from './document';
import { type RoofName, roofNameOf } from './roof-names';
import { type ObjectKind, objectKindOf } from './site-objects';

/**
 * The Objects list by kind (owner pick 2026-12-07, sample A): one row a kind with how
 * many and where, opening to its things, each named by its kind and its number. A search shows only
 * past `OBJECTS_SEARCH_FROM` things: a short list is read at a glance.
 */
export const OBJECTS_SEARCH_FROM = 12;

/** One thing in the list: its kind's number in the order things were added, where it stands, how tall. */
export interface ObjectListed {
  readonly id: string;
  readonly kind: ObjectKind;
  readonly number: number;
  /** The roof it stands on; `null` on the ground. */
  readonly roof: RoofName | null;
  readonly heightM: number;
}

/** A kind's row: its things, and the places they stand, each roof once in the design's order, the ground last. */
export interface ObjectGroup {
  readonly kind: ObjectKind;
  readonly things: readonly ObjectListed[];
  readonly roofs: readonly RoofName[];
  readonly onGround: boolean;
}

/** A listed thing with its roof's place in the design, which orders the places. */
interface Placed extends ObjectListed {
  readonly roofAt: number | null;
}

/** The design's things as the list groups them: the kind with most first; a tie keeps the kind added first. */
export function objectGroupsOf(document: StudioDocument | null): readonly ObjectGroup[] {
  if (document === null) return [];
  const roofAt = new Map(document.roofs.map((roof, i) => [roof.id, i]));
  const byKind = new Map<ObjectKind, Placed[]>();
  for (const object of document.objects ?? []) {
    const kind = objectKindOf(object.kind);
    const things = byKind.get(kind) ?? [];
    const index = object.on === undefined ? null : (roofAt.get(object.on) ?? null);
    const roof = index === null ? null : roofNameOf(document, index);
    const listed = {
      id: object.id,
      kind,
      number: things.length + 1,
      roof,
      heightM: object.height.metres,
    };
    things.push({ ...listed, roofAt: index });
    byKind.set(kind, things);
  }
  return [...byKind.entries()]
    .map(([kind, placed]) => ({
      kind,
      things: placed.map(({ roofAt: _, ...thing }) => thing),
      ...placesOf(document, placed),
    }))
    .sort((a, b) => b.things.length - a.things.length);
}

/** Where a kind's things stand: each roof once, in the design's order, and whether any is on the ground. */
function placesOf(document: StudioDocument, things: readonly Placed[]) {
  const at = [...new Set(things.flatMap((thing) => (thing.roofAt === null ? [] : [thing.roofAt])))];
  const roofs = at.sort((a, b) => a - b).flatMap((index) => roofNameOf(document, index) ?? []);
  return { roofs, onGround: things.some((thing) => thing.roofAt === null) };
}

/**
 * The groups a search finds in: each thing whose words (`say`: its name and its place, as the screen
 * reads them) hold the search, case aside; a group with none goes. An empty search keeps every group.
 */
export function objectGroupsMatching(
  groups: readonly ObjectGroup[],
  search: string,
  say: (thing: ObjectListed) => string,
): readonly ObjectGroup[] {
  const words = search.trim().toLocaleLowerCase();
  if (words === '') return groups;
  return groups.flatMap((group) => {
    const things = group.things.filter((thing) => say(thing).toLocaleLowerCase().includes(words));
    return things.length === 0 ? [] : [{ ...group, things }];
  });
}

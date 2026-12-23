import type { StudioDocument } from './document';
import { type GroundPoint, savedPoint } from './ground';
import { type History, historyEveryState } from './history';
import type { SteelUse, SteelWalk, WALK_PIECES } from './steel-ground';
import { isWalkId, type WalkId, walkIdOf } from './steel-ids';
import { STEEL_WALK_POINTS_MAX, STEEL_WALK_POINTS_MIN, STEEL_WALKS_MAX } from './steel-values';
import type { WalkDraft } from './steel-walks-drafts';
import { alongOf, apart, lengthOf, nearestOn } from './steel-walks-site';

/**
 * What a person does to the walkways: add the ones offered or
 * drawn, change one or all, pull an end or a corner, add a corner, split one with a piece between, join
 * two at a T, take one away; and say how often people come. Each takes the design and gives the next, one
 * Undo step; `null` where it cannot be done: no steel yet, past the most a design holds. Putting the
 * first offer off is kept too, but quietly: it changes no part of the steel itself, so it is no Undo
 * step.
 */

type Piece = (typeof WALK_PIECES)[number];

/**
 * The design with its walkways changed; the same design where there is nothing to change (no steel,
 * or `change` gives `null`: the walkway is gone, an Undo took it).
 */
const withWalks = (
  document: StudioDocument,
  change: (walks: readonly SteelWalk[]) => readonly SteelWalk[] | null,
): StudioDocument => {
  const steel = document.steel;
  if (steel === undefined) return document;
  const walks = change(steel.walks);
  return walks === null ? document : { ...document, steel: { ...steel, walks } };
};

const saved = (line: readonly GroundPoint[]) => line.map(savedPoint);
/** A walkway by its roof and its line as a save keeps it. */
const walkKeyOf = (on: string, line: readonly GroundPoint[]) =>
  `${on}|${line.map((p) => `${p.east},${p.north}`).join(';')}`;

/** The highest id number a walkway of the design holds; 0 with none. */
const topIdOf = (walks: readonly SteelWalk[]): number =>
  walks.reduce((most, walk) => {
    const n = Number.parseInt(walk.id.slice(1), 10);
    return isWalkId(walk.id) && n > most ? n : most;
  }, 0);

/**
 * How many walkways the design can still take: each new one takes the next id past the highest it
 * holds, up to the most a design keeps.
 */
export const walksRoomOf = (walks: readonly SteelWalk[]): number =>
  Math.max(0, Math.min(STEEL_WALKS_MAX - walks.length, STEEL_WALKS_MAX - topIdOf(walks)));

/** The next `count` ids, past the highest a walkway of the design holds. */
function freshIds(walks: readonly SteelWalk[], count: number): WalkId[] | null {
  const top = topIdOf(walks);
  const ids = Array.from({ length: count }, (_, i) => walkIdOf(top + 1 + i));
  return ids.every((id): id is WalkId => id !== null) ? ids : null;
}

/**
 * The walkways offered or drawn, each with its own id: `ids` are those of the walkways added, in the
 * order given, past any already laid (those are left out and get no id).
 */
export function walksAdded(
  document: StudioDocument,
  given: readonly WalkDraft[],
): { readonly document: StudioDocument; readonly ids: readonly WalkId[] } | null {
  if (document.steel === undefined) return null;
  const walks = document.steel.walks;
  // A draft laid already — the same roof and line, to the centimetre a save keeps — is not laid twice
  // (an offer list of a moment before still names it): with nothing new, the design stays as it is.
  const laid = new Set(walks.map((walk) => walkKeyOf(walk.on, walk.line)));
  const drafts = given.filter((draft) => !laid.has(walkKeyOf(draft.on, saved(draft.line))));
  if (given.length > 0 && drafts.length === 0) return { document, ids: [] };
  if (drafts.length === 0 || drafts.length > walksRoomOf(walks)) return null;
  const ids = freshIds(walks, drafts.length);
  if (ids === null) return null;
  const made = drafts.map(
    (draft, i): SteelWalk => ({
      ...draft,
      id: ids[i] as WalkId,
      line: saved(draft.line),
      ...(draft.up === undefined ? {} : { up: { ...draft.up, at: savedPoint(draft.up.at) } }),
    }),
  );
  return { document: withWalks(document, (now) => [...now, ...made]), ids };
}

/** One walkway changed; the others stay. */
export const walkChanged = (
  document: StudioDocument,
  id: WalkId,
  change: (walk: SteelWalk) => SteelWalk,
): StudioDocument | null =>
  withWalks(document, (walks) =>
    walks.some((walk) => walk.id === id)
      ? walks.map((walk) => (walk.id === id ? change(walk) : walk))
      : null,
  );

/** *All walkways*: each changed the same way. */
export const walksChanged = (
  document: StudioDocument,
  change: (walk: SteelWalk) => SteelWalk,
): StudioDocument | null => withWalks(document, (walks) => walks.map(change));

/** A walkway taken away, and every join to it with it. */
export const walkRemoved = (document: StudioDocument, id: WalkId): StudioDocument | null =>
  withWalks(document, (walks) =>
    walks.some((walk) => walk.id === id)
      ? walks
          .filter((walk) => walk.id !== id)
          .map((walk) => {
            const joins = walk.joins?.filter((join) => join.walk !== id);
            if (walk.joins === undefined || joins?.length === walk.joins.length) return walk;
            const { joins: _gone, ...rest } = walk;
            return joins !== undefined && joins.length > 0 ? { ...rest, joins } : rest;
          })
      : null,
  );

/** An end or a corner pulled to a new place. */
export const walkPointMoved = (
  document: StudioDocument,
  id: WalkId,
  index: number,
  to: GroundPoint,
): StudioDocument | null =>
  walkChanged(document, id, (walk) =>
    index < 0 || index >= walk.line.length
      ? walk
      : { ...walk, line: walk.line.map((at, i) => (i === index ? savedPoint(to) : at)) },
  );

/** *Add corner*: a new corner in the middle of the stretch after `after`, or at `at`. */
export function walkCornerAdded(
  document: StudioDocument,
  id: WalkId,
  after: number,
  at?: GroundPoint,
): StudioDocument | null {
  const walk = document.steel?.walks.find((one) => one.id === id);
  if (walk === undefined) return document;
  if (walk.line.length >= STEEL_WALK_POINTS_MAX) return null;
  const a = walk.line[after];
  const b = walk.line[after + 1];
  if (a === undefined || b === undefined) return document;
  const corner = at ?? { east: (a.east + b.east) / 2, north: (a.north + b.north) / 2 };
  const line = [
    ...walk.line.slice(0, after + 1),
    savedPoint(corner),
    ...walk.line.slice(after + 1),
  ];
  return walkChanged(document, id, (one) => ({ ...one, line }));
}

/** A corner taken out; a walkway keeps its two ends at least. */
export const walkCornerRemoved = (
  document: StudioDocument,
  id: WalkId,
  index: number,
): StudioDocument | null =>
  walkChanged(document, id, (walk) =>
    walk.line.length <= STEEL_WALK_POINTS_MIN
      ? walk
      : { ...walk, line: walk.line.filter((_, i) => i !== index) },
  );

/** A line cut `m` along it: the stretch before, and the stretch after. */
function cutAt(line: readonly GroundPoint[], m: number): readonly [GroundPoint[], GroundPoint[]] {
  const cut = savedPoint(alongOf(line, m).at);
  let walked = 0;
  let index = 1;
  for (; index < line.length; index++) {
    walked += apart(line[index - 1] as GroundPoint, line[index] as GroundPoint);
    if (walked >= m) break;
  }
  return [
    [...line.slice(0, index), cut],
    [cut, ...line.slice(index)],
  ];
}

const centimetres = (m: number) => Math.round(m * 100) / 100;

/** Each stretch of a split is at least this long. */
export const WALK_SPLIT_LEAST_M = 0.5;

/** Why a walkway is not split where a person points: too near an end, or the design takes no more. */
export type WalkSplitRefusal = 'near_end' | 'most';

/**
 * Where *Split here* cuts a walkway, metres along it: the point of its line nearest `at`; a refusal
 * where a stretch would be shorter than `WALK_SPLIT_LEAST_M`, or the design has no room for the
 * second stretch.
 */
export function walkSplitAt(
  walk: SteelWalk,
  at: GroundPoint,
  walks: readonly SteelWalk[],
): { readonly m: number } | { readonly refused: WalkSplitRefusal } {
  const { m } = nearestOn(walk.line, at);
  if (m < WALK_SPLIT_LEAST_M || lengthOf(walk.line) - m < WALK_SPLIT_LEAST_M)
    return { refused: 'near_end' };
  return walksRoomOf(walks) < 1 ? { refused: 'most' } : { m };
}

/**
 * *Split here*: the walkway cut at the point of its line nearest `at`, into two stretches with their own
 * choices, joined by `piece` (a step, stairs, a ladder or a bridge, counted). The second stretch takes the
 * next id; the way up stays with the stretch it stands at, and each join with the stretch it lies on. The
 * same design with no id where the walkway is gone; the refusal where it cannot be cut there.
 */
export function walkSplit(
  document: StudioDocument,
  id: WalkId,
  at: GroundPoint,
  piece: Piece,
):
  | { readonly document: StudioDocument; readonly id: WalkId | null }
  | { readonly refused: WalkSplitRefusal } {
  const walks = document.steel?.walks ?? [];
  const walk = walks.find((one) => one.id === id);
  if (walk === undefined) return { document, id: null };
  const cut = walkSplitAt(walk, at, walks);
  const [second] = freshIds(walks, 1) ?? [];
  if ('refused' in cut) return cut;
  if (second === undefined) return { refused: 'most' };
  const { m } = cut;
  const [firstLine, secondLine] = cutAt(walk.line, m);
  const { up, joins = [], ...rest } = walk;
  const upFirst =
    up === undefined || nearestOn(firstLine, up.at).off <= nearestOn(secondLine, up.at).off;
  const later = joins
    .filter((join) => join.at > m)
    .map((join) => ({ ...join, at: centimetres(join.at - m) }));
  const first: SteelWalk = {
    ...rest,
    line: firstLine,
    edges: { ...walk.edges, end: 'none' },
    joins: [...joins.filter((join) => join.at <= m), { walk: second, at: centimetres(m), piece }],
    ...(up !== undefined && upFirst ? { up } : {}),
  };
  const next: SteelWalk = {
    ...rest,
    id: second,
    line: secondLine,
    edges: { ...walk.edges, start: 'none' },
    ...(later.length > 0 ? { joins: later } : {}),
    ...(up !== undefined && !upFirst ? { up } : {}),
  };
  const made = withWalks(document, (now) =>
    now.flatMap((one) => (one.id === id ? [first, next] : [one])),
  );
  return { document: made, id: second };
}

/** Two walkways joined at a T where `b`'s nearest end meets `a`: their rails open there, the grating counted once. */
export function walksJoined(document: StudioDocument, a: WalkId, b: WalkId): StudioDocument | null {
  const walks = document.steel?.walks ?? [];
  const one = walks.find((walk) => walk.id === a);
  const other = walks.find((walk) => walk.id === b);
  if (one === undefined || other === undefined || a === b) return null;
  const ends = [other.line[0], other.line[other.line.length - 1]] as GroundPoint[];
  const near = ends.map((end) => nearestOn(one.line, end)).sort((p, q) => p.off - q.off)[0];
  if (near === undefined || (one.joins ?? []).some((join) => join.walk === b)) return null;
  return walkChanged(document, a, (walk) => ({
    ...walk,
    joins: [...(walk.joins ?? []), { walk: b, at: Math.round(near.m * 100) / 100 }],
  }));
}

/** How often people come, and for how long: asked once a design. */
export const steelUseSet = (document: StudioDocument, use: SteelUse): StudioDocument =>
  document.steel === undefined ? document : { ...document, steel: { ...document.steel, use } };

/**
 * *Not now* on the first walkway offer, kept so it waits under All steel and is not asked again
 * (`E26`).
 */
export const walksPutOff = (document: StudioDocument): StudioDocument | null => {
  const steel = document.steel;
  if (steel === undefined) return null;
  return steel.walkLater === true
    ? document
    : { ...document, steel: { ...steel, walkLater: true } };
};

/**
 * *Not now* written into every state of the history that has steel, not as an Undo step: an Undo or a
 * Redo never lands on a state that asks the offer again. The same history when nothing changes.
 */
export const historyWithWalksPutOff = (history: History<StudioDocument>): History<StudioDocument> =>
  historyEveryState(history, (state) => walksPutOff(state) ?? state);

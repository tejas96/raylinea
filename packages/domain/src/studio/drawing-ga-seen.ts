import type { StudioDocument } from './document';
import { isHolder, membersOf, type SteelMember } from './drawing-ga-parts';
import type { SteelAsked } from './drawing-loads-seen';
import type { TablePlaced } from './drawing-placed';
import {
  blocksShared,
  cornersTo,
  panelBoxes,
  type SteelBox,
  spotDrawn,
  steelBoxes,
  stepOf,
} from './drawing-steel-boxes';
import { normalOf } from './panel-rows';
import { rowSurfaceOf } from './panel-stand';
import { upOn } from './roof-cuts';
import type { RoofScene } from './roof-scene';
import { floorOn } from './steel-card';
import { madeNothing } from './steel-counted';
import {
  cross3,
  dot3,
  minus3,
  placesIn,
  plus3,
  pointOf,
  type SteelRowMade,
  spotBoltKey,
  spotFootKey,
  times3,
  UP,
  type V3,
} from './steel-maker';

/** The kinds of table of a design: tables whose steel and panels stand alike are one kind, however far apart. */

/** Two tables alike to this much have one drawing. */
const ALIKE_M = 0.005;

/** A table on a frame of its own: its rows of panels, and the tables that stand on its posts. */
interface Unit {
  readonly rows: readonly SteelRowMade[];
  readonly placed: readonly TablePlaced[];
  /** From the world to the table: right along its low edge, up its floor, and square out of it. */
  readonly own: (at: V3) => V3;
  /** The same for a direction, which has no place. */
  readonly way: (of: V3) => V3;
}

export interface TableKind {
  /** The tables by their numbers. */
  readonly numbers: readonly number[];
  /** On so many frames: the tables of one pergola share theirs. */
  readonly frames: number;
  /** The rows of panels on the first frame, and all its steel. */
  readonly placed: readonly TablePlaced[];
  readonly rows: readonly SteelRowMade[];
  /** The boxes of the first frame, each point right along its low edge, up its floor and square out of it. */
  readonly boxes: readonly SteelBox[];
  /** A place in the maker's answer as those boxes have it. */
  readonly put: (at: V3) => V3;
  /** What its steel is made of, from the floor up. */
  readonly members: readonly SteelMember[];
  /** Straight up, as the table has it. */
  readonly up: V3;
  /** Its floor slopes, so its heights are square to it. */
  readonly sloped: boolean;
  /** Its floor falls to a drain, so its feet stand lower than the floor that its heights are over. */
  readonly falls: boolean;
  /** How steep its rows of panels stand, in degrees. */
  readonly tilts: readonly number[];
  readonly legs: number;
  /** It stands on a block that carries another table too. */
  readonly shares: boolean;
}

/** A floor that slopes less than this is level here: a drain needs as much. */
const LEVEL = Math.cos((2 * Math.PI) / 180);

export interface TablesSeen {
  readonly kinds: readonly TableKind[];
  /** The tables with no steel yet, and those whose steel an engineer draws. */
  readonly bare: readonly number[];
  readonly byEngineer: readonly number[];
}

interface SeenAsk {
  readonly document: StudioDocument;
  readonly scene: Pick<RoofScene, 'faces' | 'levels'>;
  readonly tables: readonly TablePlaced[];
  readonly steel: SteelAsked;
}

const sorted = (numbers: readonly number[]): readonly number[] =>
  [...new Set(numbers)].sort((a, b) => a - b);

/** The ways of a table, from where its first row stands on its floor. */
function waysOf({ scene }: Pick<SeenAsk, 'scene'>, { row, roof, ground }: TablePlaced) {
  const { deck } = rowSurfaceOf(scene, roof, row.at);
  const out = normalOf(ground);
  const high: V3 = [out.east, out.north, out.up];
  const turn = (row.turnDeg * Math.PI) / 180;
  const flat = cross3(high, [Math.sin(turn), Math.cos(turn), 0]);
  const right = times3(flat, 1 / Math.sqrt(dot3(flat, flat)));
  const deep = cross3(high, right);
  const from: V3 = [row.at.east, row.at.north, upOn(deck, row.at)];
  const way = (of: V3): V3 => [dot3(of, right), dot3(of, deep), dot3(of, high)];
  return { way, own: (at: V3) => way(minus3(at, from)) };
}

/** The blocks that joined, of the maker's whole answer. */
type Shared = ReturnType<typeof blocksShared>;

/** Every number that says how a table's steel and panels stand, for whether another stands so too. */
interface Shape {
  readonly kinds: readonly number[];
  readonly at: readonly number[];
}

const KEYS = 0x10000;

function shapeOf(ask: SeenAsk, shared: Shared, { rows, placed, own }: Unit): Shape {
  const { document, scene, steel } = ask;
  const { made } = steel;
  const kinds: number[] = [];
  const at: number[] = [];
  for (const row of rows) {
    const step = stepOf(steel, placed.find(({ row: { id } }) => id === row.rows[0])?.row);
    kinds.push(document.steel?.frames.find(({ id }) => id === row.frame)?.zincUm ?? 0);
    const place = (list: ArrayLike<number>, i: number) => {
      const [east, north, up] = pointOf(list, i);
      at.push(...own([east + step[0], north + step[1], up]));
    };
    for (const i of placesIn(row.bars)) {
      kinds.push((made.bars.kind[i] as number) * KEYS + (made.bars.size[i] as number));
      place(made.bars.from, i);
      place(made.bars.to, i);
    }
    for (const i of [...placesIn(row.spots), ...(shared.get(row.index) ?? [])]) {
      const foot = spotFootKey(made.spots, i);
      kinds.push((made.spots.kind[i] as number) * KEYS + (foot ?? 0), spotBoltKey(made.spots, i));
      if (spotDrawn(made, i) === null) continue;
      at.push(made.spots.long[i] as number);
      place(made.spots.at, i);
    }
  }
  for (const box of placed.flatMap((one) => panelBoxes(document, scene, one)))
    at.push(...box.corners.flatMap(own));
  return { kinds, at };
}

const isAlike = (a: Shape, b: Shape): boolean =>
  a.kinds.length === b.kinds.length &&
  a.at.length === b.at.length &&
  a.kinds.every((kind, i) => kind === b.kinds[i]) &&
  a.at.every((one, i) => Math.abs(one - (b.at[i] as number)) < ALIKE_M);

/** The tables of the maker's answer that have a frame of their own, each with those that stand on its posts. */
function unitsOf(ask: SeenAsk): Omit<TablesSeen, 'kinds'> & { readonly units: readonly Unit[] } {
  const { steel, tables } = ask;
  const { made } = steel;
  const placed = new Map(tables.map((table) => [table.row.id, table]));
  const placedOf = (rows: readonly SteelRowMade[]) =>
    rows.flatMap((row) => row.rows.flatMap((id) => placed.get(id) ?? []));
  const guests = new Map<string, SteelRowMade[]>();
  for (const row of made.rows) {
    if (row.postsOf === undefined) continue;
    guests.set(row.postsOf, [...(guests.get(row.postsOf) ?? []), row]);
  }
  const units: Unit[] = [];
  const byEngineer: number[] = [];
  const shown = new Set<number>();
  made.rows.forEach((lead, at) => {
    if (lead.postsOf !== undefined) return;
    const rows = [lead, ...(guests.get(lead.rows[0] ?? '') ?? [])];
    const own = placedOf(rows);
    const [first] = own;
    if (first === undefined) return;
    const numbers = own.map(({ number }) => number);
    if (steel.byEngineer.includes(at)) byEngineer.push(...numbers);
    else if (madeNothing(made, lead)) return;
    else units.push({ rows, placed: own, ...waysOf(ask, first) });
    for (const number of numbers) shown.add(number);
  });
  const bare = tables.flatMap(({ number }) => (shown.has(number) ? [] : [number]));
  return { units, bare: sorted(bare), byEngineer: sorted(byEngineer) };
}

const LYING: ReadonlySet<SteelBox['of']> = new Set(['roof_rail', 'under_rail', 'short_rail']);

/** Every hook, foot and clamp from the roof up to the rails it holds: the maker gives its place alone. */
function heldUp(boxes: readonly SteelBox[]): readonly SteelBox[] {
  const rails = boxes.filter(({ of }) => LYING.has(of)).flatMap(({ corners }) => corners);
  const under = rails.reduce(
    (least, [, , high]) => Math.min(least, high),
    Number.POSITIVE_INFINITY,
  );
  if (rails.length === 0 || under <= 0) return boxes;
  const stretched = ([right, deep]: V3, low: boolean): V3 => [right, deep, low ? 0 : under];
  return boxes.map((box) =>
    isHolder(box) ? { ...box, corners: cornersTo(box.corners, stretched) } : box,
  );
}

interface Alike {
  readonly unit: Unit;
  readonly numbers: readonly number[];
  readonly frames: number;
}

function kindOf(ask: SeenAsk, shared: Shared, { unit, numbers, frames }: Alike): TableKind {
  const { document, scene, steel } = ask;
  const { rows, placed, own, way } = unit;
  const lead = (row: SteelRowMade) => placed.find(({ row: { id } }) => id === row.rows[0]);
  const world = [
    ...rows.flatMap((row) => steelBoxes(steel.made, row, shared, stepOf(steel, lead(row)?.row))),
    ...placed.flatMap((one) => panelBoxes(document, scene, one)),
  ];
  const boxes = heldUp(world.map((box) => ({ ...box, corners: cornersTo(box.corners, own) })));
  const up = way(UP);
  const lent = new Set([...shared.values()].flat());
  const roof = ask.document.roofs[placed[0]?.roof ?? -1];
  const falls =
    floorOn(ask.document, roof?.id ?? '')?.fallIn !== undefined &&
    boxes.some(({ corners }) => corners.some(([, , high]) => high < -ALIKE_M));
  return {
    ...{ numbers: sorted(numbers), frames, placed, rows, boxes, members: membersOf(boxes) },
    put: (at) => own(plus3(at, stepOf(steel, placed[0]?.row))),
    ...{ up, sloped: up[2] < LEVEL, falls, tilts: placed.map(({ tiltDeg }) => tiltDeg) },
    legs: rows.reduce((sum, { legs }) => sum + legs, 0),
    shares: rows.some(
      ({ index, spots }) => shared.has(index) || placesIn(spots).some((i) => lent.has(i)),
    ),
  };
}

/** Every kind of table, the one with the lowest number first. */
export function tablesSeen(ask: SeenAsk): TablesSeen {
  const { units, bare, byEngineer } = unitsOf(ask);
  const shared = blocksShared(ask.steel.made);
  const kinds: { shape: Shape; unit: Unit; numbers: number[]; frames: number }[] = [];
  for (const unit of units) {
    const shape = shapeOf(ask, shared, unit);
    const numbers = unit.placed.map(({ number }) => number);
    const same = kinds.find((kind) => isAlike(kind.shape, shape));
    if (same === undefined) {
      kinds.push({ shape, unit, numbers, frames: 1 });
      continue;
    }
    same.numbers.push(...numbers);
    same.frames += 1;
  }
  return {
    ...{ bare, byEngineer },
    kinds: kinds
      .map((kind) => kindOf(ask, shared, kind))
      .sort((a, b) => (a.numbers[0] ?? 0) - (b.numbers[0] ?? 0)),
  };
}

import type { CableEnd } from './cable-ends';
import { goalByNodes, goalOf } from './cable-goals';
import type { CableNet } from './cable-net';
import { cableTreeOf, wayStraight, wayThen, wayTurned } from './cable-tree';
import {
  type BatteryCable,
  type CableWay,
  type GridCable,
  type GridStands,
  type LostCable,
  wayLengthM,
} from './cables';
import type { StudioWiring, WirePlace } from './wiring';
import { batteryAt } from './wiring-battery';
import { type BoxId, type CableName, cableNameOf, type SourceId } from './wiring-ids';
import type { AcBoard } from './wiring-sources';

/**
 * The cables on the grid's side of a wiring: from each inverter, and from a battery with an
 * inverter of its own, to its AC board, from the boards to their main board, and on to the meter; and the one
 * between a battery and its hybrid.
 */

/** Where the cables of the grid's side begin and end. */
export interface GridEnds {
  readonly boxes: ReadonlyMap<BoxId, CableEnd>;
  /** The batteries, by what each joins. */
  readonly batteries: ReadonlyMap<BoxId | 'ac', CableEnd>;
  /** A board, a case or the meter, by its place. */
  readonly put: (place: WirePlace) => CableEnd | null;
}

/**
 * One way from the first of some ends to the last, through all between; `null` where one finds no way. A
 * person bends its first part: the cases of the power company stand beside where it ends.
 */
export function wayThrough(
  net: CableNet,
  stops: readonly CableEnd[],
  bent: readonly number[],
): CableWay | null {
  const parts: CableWay[] = [];
  for (const [i, to] of stops.entries()) {
    const from = stops[i - 1];
    if (from === undefined) continue;
    const goal = goalOf(net, cableTreeOf(net, to.node));
    const on = goalByNodes(net, i === 1 ? bent : [], goal).wayFrom(from.node);
    if (on === null) return null;
    parts.push(wayThen(wayThen(wayTurned(from.into), on), to.into));
  }
  return parts.length === 0 ? null : wayStraight(parts.reduce(wayThen));
}

/** Metres of cable a person says there are inside the room a thing stands in: not drawn, but bought. */
export const metresInside = (place: WirePlace | undefined): number =>
  place?.on === 'inside' ? (place.insideM ?? 0) : 0;

/** What gives its power to a board by a cable of its own: a line of small inverters goes there by its string's. */
function ownCables(
  wiring: StudioWiring,
  { from }: AcBoard,
  { boxes, batteries }: GridEnds,
): readonly {
  readonly cable: CableName;
  readonly id: SourceId;
  /** `null`: its place is gone. */
  readonly end: CableEnd | null;
  readonly insideM: number;
}[] {
  const own = wiring.boxes.flatMap(({ id, place }) => {
    if (!from.includes(id)) return [];
    const end = boxes.get(id) ?? null;
    return [{ cable: cableNameOf({ of: 'box', box: id }), id, end, insideM: metresInside(place) }];
  });
  if (!from.includes('ac')) return own;
  const insideM = metresInside(batteryAt(wiring, 'ac')?.place);
  const cable = cableNameOf({ of: 'battery', joins: 'ac' });
  return [...own, { cable, id: 'ac', end: batteries.get('ac') ?? null, insideM }];
}

/**
 * The grid's side: each source to its AC board, the boards to the main one, and the last way to the meter.
 * On a site past one transformer each main board ends at its own, which an engineer places.
 */
export function gridCables(
  net: CableNet,
  wiring: StudioWiring,
  stands: GridStands,
  ends: GridEnds,
  bends: ReadonlyMap<string, readonly number[]>,
): { readonly grid: readonly GridCable[]; readonly gridLost: readonly LostCable[] } {
  const put = (place: WirePlace | null | undefined) => (place == null ? null : ends.put(place));
  const mains = stands.mains.map(({ place }) => put(place));
  const made: GridCable[] = [];
  const gridLost: LostCable[] = [];
  const run = (
    cable: Pick<GridCable, 'cable' | 'goes' | 'from'>,
    /** From the first to the last, through what stands between. */
    stops: readonly (CableEnd | null | undefined)[],
    insideM = 0,
  ) => {
    if (!stops.every((end) => end != null)) {
      gridLost.push({ cable: cable.cable, why: 'no_end' });
      return;
    }
    const way = wayThrough(net, stops, bends.get(cable.cable) ?? []);
    if (way === null) gridLost.push({ cable: cable.cable, why: 'no_way' });
    else made.push({ ...cable, way, metres: wayLengthM(way) + insideM });
  };
  for (const board of stands.boards) {
    const at = put(board.place);
    for (const { cable, id, end, insideM } of ownCables(wiring, board, ends)) {
      run({ cable, goes: 'to_board', from: [id] }, [end, at], insideM);
    }
    const { cable, from, main } = board;
    if (mains.length > 0) run({ cable, goes: 'to_main', from }, [at, mains[main]]);
  }
  // With no line to the house there is no way to a meter.
  if (mains.length <= 1 && stands.boards.length > 0 && wiring.grid !== 'none') {
    const through = stands.company
      .filter(({ kind }) => kind !== 'controller')
      .flatMap(({ place }) => put(place) ?? []);
    const from = stands.boards.flatMap((board) => board.from);
    const last = { cable: 'meter', goes: 'to_meter', from } as const;
    run(last, [mains[0] ?? put(stands.boards[0]?.place), ...through, put(stands.meter)]);
  }
  return { grid: made, gridLost };
}

/** The cable of each battery on a hybrid's port: from the battery to the inverter. */
export function batteryCables(
  net: CableNet,
  { batteries = [], boxes }: StudioWiring,
  ends: GridEnds,
  bends: ReadonlyMap<string, readonly number[]>,
): readonly BatteryCable[] {
  return batteries.flatMap(({ joins, place }): BatteryCable[] => {
    if (joins === 'ac') return [];
    const { box } = joins;
    const [from, to] = [ends.batteries.get(box), ends.boxes.get(box)];
    if (from === undefined || to === undefined) return [];
    const bent = bends.get(cableNameOf({ of: 'battery', joins: box })) ?? [];
    const way = wayThrough(net, [from, to], bent);
    if (way === null) return [];
    // In one room with its inverter the metres typed are the inverter's own way out: not this cable's.
    const other = boxes.find(({ id }) => id === box)?.place;
    const inM = other?.on === 'inside' ? 0 : metresInside(place);
    return [{ box, way, metres: wayLengthM(way) + inM }];
  });
}

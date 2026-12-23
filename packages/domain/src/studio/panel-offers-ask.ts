import type { Coordinate } from '../format/areas';
import { equatorBearing } from './compass';
import type { GroundPoint } from './ground';
import { holdOn, holdsFor, houseTurnOf, lowOf } from './panel-holds';
import type { KnownHold, PanelLie } from './panel-layout';
import type { PanelRoom, RoofRooms } from './panel-room';
import type { RoomInput } from './panel-room-blocks';
import type { PanelHold, PanelRow } from './panels';

/** How a roof is asked to be laid, and what that makes of its rows: how high, which way. */

/** How one roof is asked to be laid; what is absent follows the roof's own start. */
export interface RoofAsk {
  readonly on: string;
  readonly hold: PanelHold | null;
  readonly lie: PanelLie;
  readonly way?: PanelRow['way'];
  readonly shady?: boolean;
  readonly closer?: boolean;
  /** Rows may stand over the things people reach from below. */
  readonly over?: boolean;
  /** Over things at this height alone; absent, at each thing's own. */
  readonly overLowM?: number;
  /** Panels on a level sheet stand up to its edge: no way is kept there, and those it shuts are taken out. */
  readonly toEdge?: boolean;
  /** The higher roof beside it, by id: every row is lifted until it stands as high as the rows there. */
  readonly levelWith?: string;
  /** As it would be once its sides are measured: the spare a photo's outline keeps is given back. */
  readonly measured?: boolean;
  /** As it would be with a rail along every edge that has no wall: a stair room's top takes panels then. */
  readonly railed?: boolean;
  /** A point inside each side that is off. */
  readonly sidesOff?: readonly GroundPoint[];
  /** Rows of this roof that stay: the layout goes round them. */
  readonly stays?: readonly PanelRow[];
  /** An area a person drew: no panel stands past it. */
  readonly within?: readonly GroundPoint[];
}

/** The design an ask is read on. */
type AskedOn = RoomInput & { readonly place: Coordinate };

/** The height that brings a roof's rows level with those of the roof beside it; `null` with none asked. */
function liftedTo({ document, scene, panel }: AskedOn, rooms: RoofRooms, ask: RoofAsk) {
  const onto = document.roofs.findIndex((roof) => roof.id === ask.levelWith);
  if (onto < 0) return null;
  const by = (scene.levels[onto]?.topM ?? 0) - (scene.levels[rooms.roof]?.topM ?? 0);
  const lowM = panel.lowFlatM + by;
  // Past the highest frame the rows stay where they are: no offer builds that.
  return by <= 0 || lowM > panel.walkUnderMaxM + 1e-9 ? null : lowM;
}

/** A roof is laid again for each height its rows may stand at, so few are tried. */
const HEIGHTS_MOST = 3;

/**
 * The heights tried over a roof's things: each its own, or with more of them than a layout has time for,
 * the things of near heights together under the highest of them.
 */
function heightsTaken(heights: readonly number[]): readonly number[] {
  const sorted = [...new Set(heights)].sort((a, b) => a - b);
  const steps = sorted.slice(1).map((metres, i) => ({ i, metres: metres - (sorted[i] as number) }));
  const widest = steps.sort((a, b) => b.metres - a.metres).slice(0, HEIGHTS_MOST - 1);
  const ends = new Set([...widest.map(({ i }) => i), sorted.length - 1]);
  return sorted.filter((_, i) => ends.has(i));
}

/** The heights a roof's low edges may stand at. */
export function lowsOn(
  input: AskedOn,
  rooms: RoofRooms,
  ask: RoofAsk,
  hold: KnownHold,
): readonly number[] {
  const { panel } = input;
  // Nobody stands a tall frame on blocks or weights alone: a roof that takes no bolt raises no row.
  const raises =
    hold === 'walk_under' || holdsFor(rooms.mounting, false, rooms.material).includes('bolted');
  const own = (raises ? liftedTo(input, rooms, ask) : null) ?? lowOf(hold, panel);
  if (!raises || (hold !== 'walk_under' && ask.over !== true)) return [own];
  // A lid needs its clear height under the panels; past the highest frame a tank stays uncovered.
  const over = rooms.rooms
    .flatMap((room) => room.blocks.flatMap((block) => block.overM ?? []))
    .filter((metres) => metres <= panel.walkUnderMaxM + 1e-9);
  // Each thing by its own height: a row over a low unit stands low. The lowest comes first, so a row
  // stands no higher than it has to.
  const whole = (metres: number) => Math.ceil(metres * 100 - 1e-6) / 100;
  const lows = heightsTaken(over.map(whole).filter((metres) => metres > whole(own)));
  const asked = ask.overLowM === undefined ? lows : lows.filter((low) => low === ask.overLowM);
  return [...new Set([whole(own), ...asked])].sort((a, b) => a - b);
}

/** On a level sheet with no more panels than this, a way kept along its edge may cost more than it opens. */
const SMALL_PANELS = 50;

/**
 * Other ways to lay a roof that holds `panels` as it is asked: over its things at one of their heights
 * alone, or up to a level sheet's edge.
 */
export function otherAsks(
  input: AskedOn,
  rooms: RoofRooms,
  ask: RoofAsk,
  panels: number,
): readonly RoofAsk[] {
  // A sloped roof has no thing a row goes over, and no way to keep.
  if (rooms.rooms.some((room) => room.side !== null)) return [];
  const hold = holdOn(rooms.mounting, false, rooms.material, ask.hold);
  if (hold === 'flat_on') {
    // An area a person drew says itself how near the edge its panels go.
    const small = panels <= SMALL_PANELS && ask.within === undefined;
    return small ? [{ ...ask, toEdge: true }] : [];
  }
  const heights =
    hold === null || ask.over !== true ? [] : lowsOn(input, rooms, ask, hold).slice(1);
  return heights.length < 2 ? [] : heights.map((overLowM) => ({ ...ask, overLowM }));
}

/** The way a roof's rows look. */
export function turnOn(input: AskedOn, room: PanelRoom, lie: PanelLie, flat: boolean): number {
  if (room.side !== null) return room.ground.downDeg;
  const equator = equatorBearing(input.place.latitude);
  if (lie === 'sun' && !flat) return equator;
  const roof = input.document.roofs[room.roof];
  const house = houseTurnOf(roof?.corners ?? [], equator);
  return lie === 'east_west' && !flat ? (house + 270) % 360 : house;
}

/**
 * The lower flat roofs whose panels may be lifted out of the shade of a wall beside them, each with the
 * higher roof it would stand level with, by id: the highest one that a frame still reaches.
 */
export function levelsAbove({
  document,
  scene,
  panel,
  worked,
}: Omit<RoomInput, 'facts'>): ReadonlyMap<string, string> {
  const topOf = (roof: number) => scene.levels[roof]?.topM ?? 0;
  const sloped = new Set(scene.faces.map((face) => face.roof));
  const above = new Map<string, string>();
  document.roofs.forEach((roof, index) => {
    if (sloped.has(index)) return;
    const [highest] = (worked.edges[index] ?? [])
      .flatMap((side) => side.flatMap((edge) => (edge.state === 'under' ? (edge.other ?? []) : [])))
      .filter((other) => !sloped.has(other) && topOf(other) > topOf(index))
      .filter((other) => panel.lowFlatM + topOf(other) - topOf(index) <= panel.walkUnderMaxM + 1e-9)
      .sort((a, b) => topOf(b) - topOf(a));
    const onto = highest === undefined ? undefined : document.roofs[highest];
    if (onto !== undefined) above.set(roof.id, onto.id);
  });
  return above;
}

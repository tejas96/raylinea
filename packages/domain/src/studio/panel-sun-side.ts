import type { Coordinate } from '../format/areas';
import type { PanelMarketFacts } from '../format/panel-facts';
import { equatorBearing } from './compass';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { objectsOf } from './objects-edit';
import { alongOf, backOf, fillFrame, groundAt } from './panel-fill-ground';
import type { PanelLie } from './panel-layout';
import { turnOn } from './panel-offers-ask';
import { meetsShape } from './panel-quads';
import type { PanelRoom } from './panel-room';
import { type RoomBlock, thingRing } from './panel-room-blocks';
import { panelSizeOf, type RowLay, rowCorners, rowLayOf } from './panel-rows';
import { type WinterGap, winterGapOf } from './panel-winter-gap';
import type { HandReady } from './panel-work-ready';
import type { PanelRow } from './panels';
import { needsSun } from './panels-cut';
import { panelsOf } from './panels-edit';
import { objectSwitchOf } from './site-objects';

/**
 * The sun side of a thing that needs the sun itself, a water heater: no row offered stands
 * where its shade would reach the thing at midwinter.
 */

const QUARTER_DEG = 90;

/**
 * The ground before a thing that needs the sun, for a row whose high edge stands `riseM` over the roof:
 * from its middle to the winter gap past its front, and as far to each side as the shade swings from
 * morning to afternoon. `turnDeg`: the way to the sun that the roof's rows run square to.
 */
function sunSideOf(
  ring: readonly GroundPoint[],
  riseM: number,
  turnDeg: number,
  gap: WinterGap,
): readonly GroundPoint[] {
  const frame = fillFrame(turnDeg);
  const us = ring.map((at) => alongOf(frame, at));
  const vs = ring.map((at) => backOf(frame, at));
  const [from, to, front] = [Math.min(...us), Math.max(...us), Math.min(...vs)];
  const middle = (front + Math.max(...vs)) / 2;
  const far = front - gap(riseM, turnDeg);
  return [
    groundAt(frame, from, middle),
    groundAt(frame, to, middle),
    groundAt(frame, to + gap(riseM, turnDeg + QUARTER_DEG), far),
    groundAt(frame, from - gap(riseM, turnDeg - QUARTER_DEG), far),
  ];
}

/** What the sun side is read from. */
interface SunWork {
  readonly input: Parameters<typeof turnOn>[0];
  readonly winterGap: WinterGap;
}

/** The sun side of one thing, with the gap it is kept to. */
export type SunSide = RoomBlock & { readonly gapM: number };

/**
 * The ground a flat roof's rows keep off by their high edge, so they shade nothing that needs the sun, each
 * with its gap. Rows that look east or west keep it square to the house.
 */
export function sunSidesOn(
  { input, winterGap }: SunWork,
  room: PanelRoom,
  lie: PanelLie,
  flatOn: boolean,
): (highM: number) => readonly SunSide[] {
  const things = room.side === null ? room.blocks.filter(({ sunRing }) => sunRing) : [];
  if (things.length === 0) return () => [];
  const turnDeg = turnOn(input, room, lie === 'east_west' ? 'house' : lie, flatOn);
  return (highM) =>
    things.map(({ sunRing = [], ...thing }) => ({
      ...thing,
      ring: sunSideOf(sunRing, highM, turnDeg, winterGap),
      gapM: winterGap(highM, turnDeg),
    }));
}

/** The way to the sun that the rows of a roof run square to, read from one of them. */
function sunTurnOf(turnDeg: number, latitude: number): number {
  const off = (turn: number) => Math.cos(((turn - equatorBearing(latitude)) * Math.PI) / 180);
  return [1, 2, 3]
    .map((quarters) => turnDeg + quarters * QUARTER_DEG)
    .reduce((near, turn) => (off(turn) > off(near) + 1e-9 ? turn : near), turnDeg);
}

/**
 * Asked of the rows of a design's flat roofs: whether one stands at a place on the sun side of a thing that
 * needs the sun, nearer than the winter gap of its own high edge.
 */
export function shadesSunThing({
  document,
  panel,
  place,
  year,
}: {
  readonly document: StudioDocument;
  readonly panel: PanelMarketFacts;
  readonly place: Coordinate;
  readonly year: number;
}): (row: Pick<PanelRow, 'on' | 'low' | 'turnDeg'>, lay: RowLay) => (at: GroundPoint) => boolean {
  const things = objectsOf(document)
    .filter((object) => needsSun(object) && objectSwitchOf(object, 'blocksPanels'))
    .map((object) => ({ on: object.on, ring: thingRing(object, 0) }));
  if (things.length === 0) return () => () => false;
  const gap = winterGapOf(place, panel, year);
  return (row, lay) => {
    const highM = row.low.metres + lay.riseM;
    const turnDeg = sunTurnOf(row.turnDeg, place.latitude);
    const sides = things
      .filter(({ on }) => on === row.on)
      .map(({ ring }) => sunSideOf(ring, highM, turnDeg, gap));
    return (at) => {
      const corners = rowCorners({ at }, lay);
      return sides.some((side) => meetsShape(corners, side));
    };
  };
}

/** Rows with how each lies; one whose panel has no size is left out. */
export function laidIn(document: StudioDocument, rows: readonly PanelRow[]) {
  const { kinds } = panelsOf(document);
  return rows.flatMap((row) => {
    const spec = kinds.find(({ id }) => id === row.kind)?.spec;
    const size = spec === undefined ? null : panelSizeOf(spec, row.way);
    return size === null ? [] : [{ row, lay: rowLayOf(row, size) }];
  });
}

/** Whether one of these rows, as it is asked about, shades a solar water heater at midwinter; never on a slope. */
export function shadesHeater({ design, sloped }: HandReady, rows: readonly PanelRow[]): boolean {
  if (sloped) return false;
  const onSunSide = shadesSunThing(design);
  return laidIn(design.document, rows).some(({ row, lay }) => onSunSide(row, lay)(row.at));
}

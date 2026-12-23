import { type GroundPoint, savedPoint } from './ground';
import type { StudioPanels } from './panels';

/**
 * The places the panels of a design hold, in one walk: every point a row, an area, a
 * card's choice or a safety item keeps is sent through its roof's own move, so a field with a new
 * place is added here once and no caller leaves it behind.
 */

/** How what stands on one roof goes: its points, and how far it turns, clockwise in degrees. */
export interface PanelsMove {
  readonly place: (point: GroundPoint) => GroundPoint;
  readonly turnDeg: number;
  /** How far a length measured on the roof grows, as when a first true length sizes it; absent: 1. */
  readonly lengthBy?: number;
}

/** A row's direction, kept from 0 up to 360. */
export const turned = (deg: number, by: number) =>
  by === 0 ? deg : (((deg + by) % 360) + 360) % 360;

/**
 * The panels with each thing moved as `moveOn` says of its roof; one on a roof it says nothing of
 * stays, the very same.
 */
export function panelsPlaced(
  panels: StudioPanels,
  moveOn: (roofId: string) => PanelsMove | undefined,
): StudioPanels {
  const through = <Item extends { readonly on: string }>(
    items: readonly Item[],
    placed: (item: Item, move: PanelsMove) => Item,
  ): readonly Item[] =>
    items.map((item) => {
      const move = moveOn(item.on);
      return move === undefined ? item : placed(item, move);
    });
  const atPlaced = <Item extends { readonly on: string; readonly at: GroundPoint }>(
    item: Item,
    { place }: PanelsMove,
  ): Item => ({ ...item, at: place(item.at) });
  return {
    ...panels,
    setups: through(panels.setups, (setup, { place }) =>
      setup.sidesOff === undefined ? setup : { ...setup, sidesOff: setup.sidesOff.map(place) },
    ),
    rows: through(panels.rows, (row, { place, turnDeg }) => ({
      ...row,
      at: place(row.at),
      turnDeg: turned(row.turnDeg, turnDeg),
    })),
    keepFree: through(panels.keepFree, (area, { place }) => ({
      ...area,
      corners: area.corners.map(place),
    })),
    safety: {
      ...panels.safety,
      waysUp: through(panels.safety.waysUp, atPlaced),
      lines: through(panels.safety.lines, (line, { place }) => ({
        ...line,
        from: place(line.from),
        to: place(line.to),
      })),
      rods: through(panels.safety.rods, atPlaced),
    },
  };
}

/** Every point the panels keep, read off the one walk above. */
export function panelPoints(panels: StudioPanels): readonly GroundPoint[] {
  const points: GroundPoint[] = [];
  const keep = (point: GroundPoint) => {
    points.push(point);
    return point;
  };
  panelsPlaced(panels, () => ({ place: keep, turnDeg: 0 }));
  return points;
}

const CM = 100;
const toCm = (value: number) => Math.round(value * CM) / CM;

/** A row's direction as the save keeps it: to a hundredth of a degree. */
export const savedTurnDeg = toCm;

/**
 * The panels as the save keeps them: places to the centimetre (E032), a direction to a hundredth of
 * a degree, and the typed size to the two decimals it is typed with.
 */
export function panelsToCentimetre(panels: StudioPanels): StudioPanels {
  const kept = panelsPlaced(panels, () => ({ place: savedPoint, turnDeg: 0 }));
  return {
    ...kept,
    rows: kept.rows.map((row) => ({ ...row, turnDeg: savedTurnDeg(row.turnDeg) })),
    ...(kept.askedKwp === undefined ? {} : { askedKwp: toCm(kept.askedKwp) }),
  };
}

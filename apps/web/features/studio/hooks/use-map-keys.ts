'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { KeyboardEvent, RefObject } from 'react';
import type { StudioDrive } from '../components/StudioCameraRig';
import { partArrowed } from './steel-part-keys';

export type Arrow = readonly [number, number];

/** Each arrow key's move, east and north. */
export const arrowKeys: Readonly<Record<string, Arrow>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

/**
 * The map's keys while it has the focus, as a map's: the arrows move it, plus and minus zoom, and 0
 * shows every roof again. In LiDAR, with a roof's sheet open for a person who may edit, the arrows move its building
 * 10 cm the way they point on the screen, as the sheet's own arrows do; with a row of panels in hand
 * they move that row as far, and with Shift a centimetre (`T-M05-004`, G18); a picked leg of the steel
 * goes 5 cm, 1 cm with Shift, along its row or its foot up its rafter, a picked purlin or join as far up
 * its panel or along its row, and a picked beam one leg line along its row (`T-M05-005`). A thing of the
 * wiring in hand goes 10 cm: along its wall and up it, or over its floor (`T-M05-006`). A key held with Ctrl,
 * Cmd or Alt is the browser's, never the map's.
 */
export function useMapKeys(
  drive: RefObject<StudioDrive | null>,
  {
    lidar,
    panels,
    steel,
    wiring,
    step,
  }: Pick<StudioScreen, 'lidar' | 'panels' | 'steel' | 'wiring' | 'step'>,
  turnOf: () => number,
) {
  /** An arrow on the steel in hand. */
  const steelArrowed = ([east, north]: Arrow, key: string, turn: number, fine: boolean) => {
    if (!steel.here) return false;
    if (steel.legs.moves.nudge(east, north, turn, fine)) return true;
    const part = steel.editable ? steel.hand.acts : null;
    return part !== null && partArrowed(part, steel.hand.moves, key, fine);
  };
  /** What is in hand takes the arrow first; with nothing in hand the map moves. */
  const arrowed = (arrow: Arrow, key: string, fine: boolean, controls: StudioDrive) => {
    const [east, north] = arrow;
    if (step === 'wiring' && wiring.foot?.kind === 'move') {
      wiring.moves.nudge(east, north);
      return;
    }
    const turn = turnOf();
    if (lidar.moves.arrow(east, north, turn) || steelArrowed(arrow, key, turn, fine)) return;
    if (!panels.rowMoves.nudge(east, north, turn, fine)) controls.nudge(east, north);
  };
  return (event: KeyboardEvent<HTMLElement>) => {
    const controls = drive.current;
    if (controls === null || event.ctrlKey || event.metaKey || event.altKey) return;
    const arrow = arrowKeys[event.key];
    if (arrow !== undefined) {
      arrowed(arrow, event.key, event.shiftKey, controls);
    } else if (event.key === '0') controls.whole();
    else if (event.key === '+' || event.key === '=') controls.zoomIn();
    else if (event.key === '-' || event.key === '_') controls.zoomOut();
    else return;
    event.preventDefault();
  };
}

import type { PanelRow } from './panels';
import type { STEEL_READY, SteelFrame, SteelReady } from './steel';

/**
 * What a frame is made of by its kind, read from the design alone: which maker makes a row's table, and so
 * what the row has — lines of legs, a wind shield, a low edge the rules ask of it. The maker, the sheets
 * and the engineer's list all ask here, so none offers what another never makes.
 */

/** A ready frame this release knows by name. */
export type KnownReady = (typeof STEEL_READY)[number];

/** The ready frames whose own maker decides, whatever the row's hold: a maker's system or kit. */
const MAKER_FRAMES: ReadonlySet<KnownReady> = new Set(['cable', 'railless', 'in_roof']);
/** The ready frames with no lines of legs of their own: those, and a pergola's posts. */
export const NO_LEG_LINES: ReadonlySet<KnownReady> = new Set([...MAKER_FRAMES, 'pergola']);
/** The frames on a roof's own feet with rails under the panels, as a sheet or a seam roof takes them. */
export const ON_ROOF_RAILS: ReadonlySet<KnownReady> = new Set(['long_rail', 'short_rail', 'clamp']);
/** Whether a frame's ready name is one of a set: a name this release does not know is in none. */
export const readyIn = (set: ReadonlySet<KnownReady>, ready: SteelReady): boolean =>
  (set as ReadonlySet<string>).has(ready);

/** Which maker makes a table: a frame on legs, a low frame of weights, one on the roof itself, a pergola. */
export type TableMaker = 'frame' | 'low' | 'roof' | 'pergola';

/** The maker of a table, by its frame where that decides, else by how its row is held; `null`: none yet. */
export function tableMakerOf(
  hold: PanelRow['hold'],
  ready: SteelFrame['ready'],
): TableMaker | null {
  if (hold === 'walk_under' && ready === 'pergola') return 'pergola';
  // A cable frame holds a low frame on a cover as well as a row lying on a sloped roof; rail-less and
  // in-roof say so themselves where a row does not lie on a roof they take.
  if (readyIn(MAKER_FRAMES, ready)) return 'roof';
  switch (hold) {
    case 'blocks':
    case 'bolted':
    case 'walk_under':
      return 'frame';
    case 'weights':
      return 'low';
    case 'flat_on':
      return 'roof';
    default:
      return null;
  }
}

/** The maker's frames with no end clamp: a cable frame's own parts, and in-roof's own kit. */
const NO_END_CLAMP: ReadonlySet<KnownReady> = new Set(['cable', 'in_roof']);

/** The maker of a table whose panels end clamps hold; `null` where none do. */
export function clampMakerOf(
  hold: PanelRow['hold'],
  frame: Pick<SteelFrame, 'ready' | 'hold'>,
): TableMaker | null {
  if (readyIn(NO_END_CLAMP, frame.ready)) return null;
  const maker = tableMakerOf(hold, frame.ready);
  // Bolts through the panel's own holes hold it on a frame on legs, where the frame says so.
  return maker === 'frame' && frame.hold === 'bolts' ? null : maker;
}

/**
 * Whether a row's table takes a wind shield (MNRE 3.7): a frame on legs with one high edge. A tent's two
 * sides meet at theirs, and no other maker makes one.
 */
export const takesShield = (
  hold: PanelRow['hold'],
  ready: SteelFrame['ready'],
  tent: boolean,
): boolean => !tent && tableMakerOf(hold, ready) === 'frame';

/** Half a hair, so a low edge typed as the least itself is not under it. */
const SAME_M = 1e-6;

/** Whether a row stands lower than the rules' least low edge; one that lies on its roof is asked none. */
export const lowEdgeShort = (hold: PanelRow['hold'], lowM: number, leastM: number): boolean =>
  hold !== 'flat_on' && lowM < leastM - SAME_M;

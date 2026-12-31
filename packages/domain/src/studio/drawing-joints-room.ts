import { type Bench, namedOn, type PartLook } from './drawing-joints-bench';
import type { JointSeen } from './drawing-joints-kinds';
import type { JointBar } from './drawing-joints-near';
import type { JointsWords } from './drawing-joints-words';
import type { DrawingInk, DrawingMark } from './drawing-marks';
import type { Room } from './drawing-pen';
import { inkOfBar } from './drawing-shop';
import type { SteelMade } from './steel-maker';
import type { SteelBarKind } from './steel-parts';

/** What the picture of a joint is asked with, the rooms of its box, and how its parts look. */

export interface JointAsk<Of extends JointSeen['of'] = JointSeen['of']> {
  readonly made: SteelMade;
  readonly joint: Extract<JointSeen, { of: Of }>;
  readonly words: JointsWords;
  /** The room of the picture in its box. */
  readonly room: Room;
}

const FILL: Readonly<Partial<Record<SteelBarKind, DrawingInk>>> = {
  ...{ leg: 'head', post: 'head', brace: 'head', cross: 'head', knee: 'head' },
  ...{ rafter: 'floor', rail: 'floor' },
};
/** How a bar of a joint looks: in the colour that it has on each sheet. */
export const lookOfBar = ({ kind }: JointBar): PartLook => ({
  ink: inkOfBar(kind),
  fill: FILL[kind] ?? 'glass',
});

export const CONCRETE: PartLook = { ink: 'soft', fill: 'thing' };
export const PLATE: PartLook = { ink: 'ink', fill: 'head' };
/** A piece of an angle, a clamp and what else is cut or bought small. */
export const PIECE: PartLook = { ink: 'ink', fill: 'soft' };

/** Past the parts of a joint a bar goes on so far, in millimetres of the steel. */
export const PAST = 60;

/** The room of the parts as they stand, and beside it a plate from its face; each with room for its sizes. */
export const mainRoom = ({ x, y, w, h }: Room): Room => ({ x: x + 1, y, w: w * 0.49, h: h - 7 });
export const sideRoom = ({ x, y, w, h }: Room): Room => ({
  ...{ x: x + w * 0.67, y: y + 12 },
  ...{ w: w * 0.25, h: h - 12 - 13 },
});
/** The whole room, where nothing stands beside the parts; `under`: what its sizes take. */
export const wideRoom = ({ x, y, w, h }: Room, under = 7): Room => ({
  ...{ x: x + 2, y: y + 6 },
  ...{ w: w - 4, h: h - 6 - under },
});

/** The name of a view, over it. */
export const viewNamed = (bench: Bench, says: string, up: number): DrawingMark =>
  namedOn(says, [bench.at[0], bench.room.y - up], bench.room.w + 14);

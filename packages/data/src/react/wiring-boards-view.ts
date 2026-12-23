import {
  type BoxId,
  type BoxLoad,
  boardsOf,
  type FaultTone,
  faultTone,
  mainsOfWiring,
  type WiredBox,
  type WiringRules,
} from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import type { BoardRow, BoardView, BoxRow } from './wiring-boards-shown';

/**
 * The inverters of a big site by the board they end at (`T-M05-006`, `E52` `E53`): its main boards, or with
 * one of them its AC boards. A list of 40 inverters is nobody's to read.
 */
const boardsIn = (
  { wiring }: WiringWorks,
  rules: WiringRules,
): readonly (readonly WiredBox[])[] => {
  const mains = mainsOfWiring(wiring, rules.facts.supply);
  return mains.length > 1 ? mains : boardsOf(mains[0] ?? []);
};

/** The worst tone of what is wrong with some inverters. */
function toneOf({ faults }: WiringWorks, nths: ReadonlySet<number>): FaultTone | null {
  const mine = faults.filter((fault) => 'box' in fault && nths.has(fault.box));
  if (mine.length === 0) return null;
  return mine.some((fault) => faultTone(fault) === 'red') ? 'red' : 'amber';
}

const loadsOf = ({ read }: WiringWorks, boxes: readonly WiredBox[]): readonly BoxLoad[] => {
  const ids = new Set(boxes.map(({ id }) => id));
  return read.boxes.filter(({ box }) => ids.has(box.id));
};

export const boardRowsOf = (works: WiringWorks, rules: WiringRules): readonly BoardRow[] =>
  boardsIn(works, rules).map((boxes, i) => {
    const loads = loadsOf(works, boxes);
    return {
      ...{ nth: i + 1, boxes: boxes.length },
      panels: loads.reduce((sum, { panels }) => sum + panels, 0),
      tone: toneOf(works, new Set(loads.map(({ nth }) => nth))),
    };
  });

/** The first and the last of some numbers that follow each other; `null` where they do not. */
function spanOf(nths: readonly number[]): BoxRow['span'] {
  const [first, last] = [Math.min(...nths), Math.max(...nths)];
  return nths.length > 1 && last - first === nths.length - 1 ? [first, last] : null;
}

/** The row of each of some inverters, with its panels and its strings. */
const boxRowsOf = (works: WiringWorks, boxes: readonly WiredBox[]): readonly BoxRow[] =>
  loadsOf(works, boxes).map(({ box, nth, panels, strings }) => ({
    ...{ box: box.id, nth, panels, strings: strings.length, span: spanOf(strings) },
    tone: toneOf(works, new Set([nth])),
  }));

/** The inverters that no board takes: each stands at a transformer of its own. */
export function boardlessOf(works: WiringWorks, rules: WiringRules): readonly BoxRow[] {
  const on = new Set(boardsIn(works, rules).flatMap((boxes) => boxes.map(({ id }) => id)));
  return boxRowsOf(
    works,
    works.wiring.boxes.filter(({ id }) => !on.has(id)),
  );
}

/** The inverters of one board, from 0; `null` where there is no such board any more. */
export function boardViewOf(
  works: WiringWorks,
  board: number,
  rules: WiringRules,
): BoardView | null {
  const boxes = boardsIn(works, rules)[board];
  if (boxes === undefined) return null;
  return { nth: board + 1, boxes: boxRowsOf(works, boxes), near: null };
}

/** The board that an inverter touched on the house ends at, opened on it; `null` where none takes it. */
export function boardNear(works: WiringWorks, near: BoxId, rules: WiringRules): BoardView | null {
  const board = boardsIn(works, rules).findIndex((boxes) => boxes.some(({ id }) => id === near));
  const view = boardViewOf(works, board, rules);
  return view && { ...view, near };
}

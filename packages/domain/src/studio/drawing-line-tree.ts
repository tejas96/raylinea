import type { CableMarked, LinePart } from './drawing-electric';
import {
  type BoardAt,
  boardKey,
  boardsMerged,
  type GroupAt,
  groupsTogether,
  type LineLevel,
  type SourceAt,
  type StringsAt,
  sourcesDrawn,
  span,
  together,
} from './drawing-line-alike';
import {
  batteryPart,
  boxLineParts,
  breakerPart,
  combinerPart,
  dcDutyOf,
  leakPart,
  mainBreaker,
  smallPartOf,
} from './drawing-parts';
import { batteryAt } from './wiring-battery';
import type { SourceId } from './wiring-ids';
import { linesOf } from './wiring-lines';
import { optimisedPanels } from './wiring-optimisers';
import type { BoardParts, Phased, WiredAsk, WiringParts } from './wiring-parts';
import { panelKey } from './wiring-runs';
import type { StringRead } from './wiring-string-reads';

/** The single line diagram of a wiring, made of what stands on each of its ways. */

const partsIn = (part: LinePart | null): readonly LinePart[] => (part === null ? [] : [part]);

/** One string, or a line of small inverters, with nothing on its way. */
const plainAt = (nth: number, panels: number): StringsAt => ({
  ...{ nths: [nth], marks: [nth], panels: [panels, panels], input: null, first: false },
  ...{ atPanels: false, optimised: false, fused: false, combiners: [], combinerParts: [] },
});

/** The strings of one inverter, each on a line of its own; those of a combiner on one. */
function stringsOn({ ask, parts, cables: marked }: Making, nth: number): readonly StringsAt[] {
  const { read, cables, worked, wiring } = ask;
  const load = read.boxes.find((box) => box.nth === nth);
  const mine = read.strings.filter(({ box }) => box === nth);
  const under = optimisedPanels(wiring);
  const optimised = ({ panels }: StringRead) => panels.some((panel) => under.has(panelKey(panel)));
  const stands = cables.combinerStands;
  const own = stands.flatMap((stand, i) => (stand.box === load?.box.id ? [{ stand, i }] : []));
  if (own.length > 0)
    return own.map(({ stand, i }): StringsAt => {
      const ids = new Set<string>(stand.strings);
      const strings = mine.filter(({ string }) => ids.has(string.id));
      const at = stands.length < 2 ? null : i + 1;
      return {
        ...{ nths: strings.map((each) => each.nth), optimised: strings.some(optimised) },
        ...{ panels: span(strings.map(({ panels }) => panels.length)), input: null, first: false },
        ...{ atPanels: false, fused: false, combiners: at === null ? [] : [at] },
        marks: marksOf(marked, (goes) => goes.from === 'combiner' && goes.nth === at),
        combinerParts: [combinerPart(stand, ask, parts)],
      };
    });
  const fused = new Set(worked.strings.flatMap((work) => (work.needsFuse ? [work.nth] : [])));
  const seen = new Set<number>();
  return [...mine]
    .sort((a, b) => a.input - b.input || a.nth - b.nth)
    .map((on): StringsAt => {
      const { string, nth: number, input, panels } = on;
      const first = !seen.has(input);
      seen.add(input);
      return {
        ...{ ...plainAt(number, panels.length), input: input + 1, first, fused: fused.has(number) },
        ...{ atPanels: parts.atPanels.has(string.id), optimised: optimised(on) },
      };
    });
}

export interface Making {
  readonly ask: WiredAsk;
  readonly parts: WiringParts;
  readonly phased: readonly Phased[];
  readonly cables: readonly CableMarked[];
}

/** The marks of the cables that go the way `is` says. */
const marksOf = (
  cables: readonly CableMarked[],
  is: (goes: CableMarked['goes']) => boolean,
): readonly number[] => cables.filter(({ goes }) => is(goes)).map(({ mark }) => mark);

function sourceAt(making: Making, id: SourceId): SourceAt | null {
  const { ask, parts, phased, cables } = making;
  const { read, wiring } = ask;
  const fed = phased.find(({ part }) => part.goes === 'to_board' && part.from.includes(id));
  const none = { made: null, batteryMarks: [], strings: [], nths: [] };
  const breaker = breakerPart(fed, ask);
  if (id === 'ac') {
    const battery = batteryAt(wiring, 'ac');
    if (battery === null) return null;
    const marks = marksOf(cables, ({ from }) => from === 'ac_battery');
    return { ...none, is: 'battery', itself: batteryPart(battery), breaker, marks };
  }
  const line = read.strings.find(({ string }) => string.id === id);
  if (line !== undefined) {
    const { nth, string, panels } = line;
    return {
      ...{ ...none, is: 'line', nths: [nth], strings: [plainAt(nth, panels.length)], breaker },
      ...{ itself: smallPartOf(wiring, string), marks: [nth] },
    };
  }
  const box = parts.boxes.find(({ load }) => load.box.id === id);
  if (box === undefined) return null;
  const { nth } = box.load;
  const only = read.boxes.length < 2;
  const at = (one: number | null) => one === nth || (one === null && only);
  return {
    ...{ is: 'box', nths: [nth], itself: null, breaker, strings: stringsOn(making, nth) },
    made: boxLineParts(box, ask, parts, dcDutyOf(ask)),
    marks: marksOf(cables, (goes) => goes.from === 'inverter' && at(goes.nth)),
    batteryMarks: marksOf(cables, (goes) => goes.from === 'battery' && at(goes.at)),
  };
}

/** One ACDB, or a main one, by its place in the list. */
const boardAt = (board: BoardParts, i: number, many: number) => ({
  ...{ nths: many < 2 ? [] : [i + 1], many: 1 },
  ...{ outs: partsIn(mainBreaker(board)), leaks: partsIn(leakPart(board)) },
});

/** The ACDBs, each with what feeds it and the number of its main one. */
function boardsAt(making: Making, level: LineLevel): readonly (BoardAt & { under: number })[] {
  const { ask, parts, phased, cables } = making;
  const { boards, mains } = parts;
  return boards.map((board, i) => {
    const sources = board.from.flatMap((id) => sourceAt(making, id) ?? []);
    const into = phased.find(({ part }) => part.goes === 'to_main' && part.cable === board.cable);
    const at = boards.length < 2 ? null : i + 1;
    const goesOn = (goes: CableMarked['goes']) =>
      mains.length === 0 ? goes.from === 'last' : goes.from === 'board' && goes.nth === at;
    return {
      ...{ ...boardAt(board, i, boards.length), under: board.main, stands: true },
      ...{ marks: marksOf(cables, goesOn), breakers: partsIn(breakerPart(into, ask)) },
      sources: sourcesDrawn(sources, level),
    };
  });
}

/** What feeds no ACDB: an inverter so large that a transformer of its own takes it. */
function sourcesAlone(making: Making, level: LineLevel): readonly GroupAt[] {
  const { read, wiring } = making.ask;
  const fed = new Set<SourceId>(making.parts.boards.flatMap(({ from }) => from));
  const ids: readonly SourceId[] = [
    ...read.boxes.map(({ box }) => box.id),
    ...linesOf(wiring).map(({ string }) => string.id),
  ];
  const sources = ids.filter((id) => !fed.has(id)).flatMap((id) => sourceAt(making, id) ?? []);
  if (sources.length === 0) return [];
  const none = { nths: [], many: 1, outs: [], leaks: [], breakers: [], marks: [], stands: false };
  return [{ main: null, boards: [{ ...none, sources: sourcesDrawn(sources, level) }] }];
}

/** The diagram of a wiring, with as much of it alike together as `level` says. */
export function lineTree(making: Making, level: LineLevel): readonly GroupAt[] {
  const { boards: all, mains } = making.parts;
  const boards = boardsAt(making, level);
  const last = marksOf(making.cables, ({ from }) => from === 'last');
  const grouped = (of: readonly BoardAt[]) =>
    level === 'each' ? of : together(of, boardKey(level), boardsMerged(level));
  const alone = sourcesAlone(making, level);
  if (mains.length === 0)
    return all.length === 0 ? alone : [{ main: null, boards: grouped(boards) }, ...alone];
  const groups = mains.map(
    (main, i): GroupAt => ({
      main: { ...boardAt(main, i, mains.length), marks: mains.length === 1 ? last : [] },
      boards: grouped(boards.filter(({ under }) => under === i)),
    }),
  );
  return [...(level === 'each' ? groups : groupsTogether(groups, level)), ...alone];
}

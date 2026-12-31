import type { StudioWiring } from './wiring';
import { breakerKindOf, breakerOf, type CablePick } from './wiring-cable-size';
import type { FeedsAt, WiringCheck } from './wiring-check-kinds';
import type { SourceId } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { linesOf } from './wiring-lines';
import type { WiringWorked } from './wiring-protect';
import type { GridPart } from './wiring-protect-grid';
import { type AcSource, acBoardsOf, acSourcesOf, ampsTogether } from './wiring-sources';

/** One that gives 1 phase needs 2 poles, also on a 3-phase meter; several share its three phases. */
export const phasesOn = (sources: readonly AcSource[]): 1 | 3 =>
  sources.some(({ phases, phase }) => phases === 3 || (sources.length > 1 && phase !== undefined))
    ? 3
    : 1;

/** The poles of a breaker or a switch: every wire of its cable is cut, the neutral too. */
export const polesOf = (phases: 1 | 3): 2 | 4 => (phases === 3 ? 4 : 2);

/** What a breaker is chosen by. */
interface Broken {
  readonly amps: number;
  /** `null`: more than any breaker of the list. */
  readonly breakerA: number | null;
  readonly phases: 1 | 3;
}

/** Those of one breaker and as many poles are one line: the one of the most amps, and all of them. */
function alikeOf<On extends Broken>(all: readonly On[]) {
  const lines = new Map<string, { readonly most: On; readonly all: On[] }>();
  for (const one of [...all].sort((a, b) => b.amps - a.amps)) {
    const key = `${one.breakerA}:${one.phases}`;
    const line = lines.get(key);
    if (line === undefined) lines.set(key, { most: one, all: [one] });
    else line.all.push(one);
  }
  return [...lines.values()];
}

/** Every size among some cables, the thinnest first. */
export function sizesOf(parts: readonly { readonly pick: CablePick }[]): readonly CablePick[] {
  const sizes = new Map(parts.map(({ pick }) => [`${pick.sideBySide}:${pick.mm2}`, pick]));
  const thick = ({ mm2, sideBySide }: CablePick) => mm2 * sideBySide;
  return [...sizes.values()].sort((a, b) => thick(a) - thick(b));
}

/**
 * What gives its power to each main breaker whose cable is not drawn. Past one transformer an engineer
 * places it, one for each group; and with no meter nobody told where the house's own cable starts.
 */
function bareMains(
  wiring: StudioWiring,
  sources: readonly AcSource[],
  { supply }: WiringRules['facts'],
): readonly (readonly AcSource[])[] {
  const boards = acBoardsOf(wiring, supply);
  const mains = [...new Set(boards.map(({ main }) => main))];
  if (mains.length <= 1) return wiring.grid === 'none' && sources.length > 1 ? [sources] : [];
  return mains.map((main) => {
    const ids = new Set(boards.flatMap((board) => (board.main === main ? board.from : [])));
    return sources.filter(({ id }) => ids.has(id));
  });
}

/**
 * Each size of breaker with its cables: the inverters', the lines' and the battery's, the ones from an AC
 * board to the main one, then the main one.
 */
export function feedChecks(
  { wiring, rules }: { readonly wiring: StudioWiring; readonly rules: WiringRules },
  { grid, combiners, batteries }: WiringWorked,
): readonly WiringCheck[] {
  const { breaker, supply, loss } = rules.facts;
  const sources = acSourcesOf(wiring, supply);
  const lineIds = new Set<SourceId>(linesOf(wiring).map(({ string }) => string.id));
  const atOf = ([id]: GridPart['from']): FeedsAt =>
    id === 'ac' ? 'battery' : id !== undefined && lineIds.has(id) ? 'line' : 'box';
  const feeds = grid.filter(({ goes }) => goes === 'to_board');
  const goesTo = (to: GridPart['goes']) => grid.filter(({ goes }) => goes === to);
  const lines: WiringCheck[] = [];
  const sized = (amps: number | null) =>
    amps === null ? null : { amps, kind: breakerKindOf(breaker, amps) };
  const add = (at: FeedsAt, parts: readonly GridPart[]) => {
    const all = parts.map((part) => {
      const phases = phasesOn(sources.filter(({ id }) => part.from.includes(id)));
      return { part, amps: part.amps, breakerA: part.breakerA, phases };
    });
    for (const { most, all: mine } of alikeOf(all)) {
      const { amps, breakerA, phases } = most;
      const own = mine.map(({ part }) => part);
      const worst = own.reduce((a, b) => (b.lossPercent > a.lossPercent ? b : a), most.part);
      const { cable, lossPercent } = worst;
      const { times } = breaker;
      lines.push({
        kind: 'breaker',
        at,
        breaker: sized(breakerA),
        amps,
        times,
        count: own.length,
        poles: polesOf(phases),
      });
      lines.push({
        ...{ kind: 'ac_cable', at, cable, picks: sizesOf(own), breakerA, lossPercent },
        thin: own.some(({ state }) => state === 'cannot'),
        overPercent: own.some(({ state }) => state === 'loses') ? loss.acPercent : null,
      });
    }
  };
  for (const at of ['box', 'line', 'battery'] as const) {
    add(
      at,
      feeds.filter(({ from }) => atOf(from) === at),
    );
  }
  add('board', goesTo('to_main'));
  if (feeds.length > 1) add('main', goesTo('to_meter'));
  const bare = bareMains(wiring, sources, rules.facts).map((mine) => {
    const amps = ampsTogether(mine);
    return { amps, breakerA: breakerOf(breaker, amps), phases: phasesOn(mine) };
  });
  for (const { most, all } of alikeOf(bare)) {
    const { amps, phases, breakerA } = most;
    const own = { breaker: sized(breakerA), times: breaker.times, count: all.length };
    lines.push({ kind: 'breaker', at: 'main', amps, poles: polesOf(phases), ...own });
  }
  const hot = [...grid, ...combiners, ...batteries].find(({ hotKind }) => hotKind);
  if (hot !== undefined) lines.push({ kind: 'hot_cable', cable: hot.cable });
  return lines;
}

import type { WiringMarketFacts } from '../format/wiring-facts';
import { type GridCable, type WiringCables, wayLengthM } from './cables';
import type { StudioWiring } from './wiring';
import { batteryAt } from './wiring-battery';
import {
  breakerOf,
  type CableList,
  type CablePick,
  type CableWork,
  cableFor,
  carriedA,
  carriesIt,
  losesTooMuch,
  lossPercent,
  needsHotKind,
  percentPerOhm,
  pickOf,
  thicker,
  thickList,
} from './wiring-cable-size';
import { type CableName, cableNameOf, type SourceId } from './wiring-ids';
import { type AcSource, acSourcesOf, ampsTogether, supplyVolts } from './wiring-sources';

/**
 * The grid's side of a wiring: the amps of each inverter and of several together, the
 * breaker of each part of the way, and its cable. A cable always carries its breaker, and the whole way
 * from an inverter to where solar joins loses no more than the market allows.
 */

/** Whether a cable is right: it `loses` too much, which only warns, or it `cannot` carry its breaker. */
export type CableState = 'good' | 'loses' | 'cannot';

/** One part of the way from the inverters to where solar joins. */
export interface GridPart {
  readonly cable: CableName;
  readonly goes: GridCable['goes'];
  /** Everything whose power it carries. */
  readonly from: readonly SourceId[];
  /** With the spare that is bought. */
  readonly metres: number;
  /** The most that flows, on the phase that carries the most. */
  readonly amps: number;
  /** `null`: more than any breaker of the list. */
  readonly breakerA: number | null;
  readonly pick: CablePick;
  readonly lossPercent: number;
  /** What the whole way to where solar joins loses, of the source that loses the most on it. */
  readonly wayLossPercent: number;
  /** It lies where only a cable made for 90 °C may lie. */
  readonly hotKind: boolean;
  /** How hot the air round it gets. */
  readonly heatC: number;
  /** What it carries there; `null`: the market does not list its size. */
  readonly carriesA: number | null;
  readonly state: CableState;
}

const ROOT_3 = Math.sqrt(3);
/** Bought for each metre of way: the ends, and what is cut off. */
export const SPARE_TIMES = 1.1;
const HAIR = 1e-9;

/**
 * What a part is asked by: the metres of its way, with no spare, and how many of them carry all its amps.
 * Each small inverter on a line adds its own, so under the panels a line loses half as much.
 */
type PartWay = Omit<GridCable, 'way'> & { readonly lossM: number };

/** A part of the way while its cable is chosen. */
interface PartAt {
  readonly part: PartWay;
  readonly amps: number;
  readonly breakerA: number | null;
  readonly work: CableWork;
  /** The cables it is chosen from. */
  readonly list: CableList;
  /** The most side by side: to lose less, up to twice as many as carry it. */
  readonly besideMost: number;
  /** A size a person picked stays. */
  readonly byHand: boolean;
  pick: CablePick;
}

/** The whole way of one source: every part its power goes through. */
const wayOf = (parts: readonly PartAt[], source: SourceId) =>
  parts.filter(({ part }) => part.from.includes(source));

/**
 * Takes the next size, one part at a time, where the whole way of a source loses too much: the part that loses
 * the most first.
 */
function thickened(
  parts: readonly PartAt[],
  sources: readonly AcSource[],
  mostPercent: number,
): void {
  const lossOf = ({ list, pick, work }: PartAt) => lossPercent(list, pick, work);
  for (const { id } of sources) {
    const way = wayOf(parts, id);
    while (way.reduce((total, part) => total + lossOf(part), 0) > mostPercent + HAIR) {
      const [worst] = way
        .flatMap((part) => {
          const next = part.byHand ? null : thicker(part.list, part.pick, part.besideMost);
          return next === null ? [] : [{ part, next }];
        })
        .sort((a, b) => lossOf(b.part) - lossOf(a.part));
      if (worst === undefined) break;
      worst.part.pick = worst.next;
    }
  }
}

/**
 * What the ways lose: the most on each part, and the parts at fault. Of a way that still loses too much
 * that is the one that loses the most of it, not the short ones.
 */
function waysLost(parts: readonly PartAt[], sources: readonly AcSource[], mostPercent: number) {
  const lossOf = ({ list, pick, work }: PartAt) => lossPercent(list, pick, work);
  const most = new Map<PartAt, number>();
  const losers = new Set<PartAt>();
  for (const { id } of sources) {
    const way = wayOf(parts, id);
    const sum = way.reduce((total, part) => total + lossOf(part), 0);
    for (const part of way) most.set(part, Math.max(sum, most.get(part) ?? 0));
    const [worst] = [...way].sort((a, b) => lossOf(b) - lossOf(a));
    if (worst !== undefined && losesTooMuch(sum, mostPercent)) losers.add(worst);
  }
  return { most, losers };
}

/** Whether a part starts on a roof: at an inverter that stands there, or under the panels. */
function onRoof(wiring: StudioWiring, { goes, from }: PartWay): boolean {
  if (goes === 'to_meter') return false;
  return from.some((id) => {
    const thing =
      id === 'ac' ? batteryAt(wiring, 'ac') : wiring.boxes.find((each) => each.id === id);
    return thing == null || thing.place.on === 'roof';
  });
}

/** The cables a part is chosen from: none that is too thick for an inverter's terminal goes on one. */
export const partList = (goes: GridCable['goes'], facts: WiringMarketFacts): CableList =>
  thickList(facts, goes === 'to_board' ? facts.aluminium.atInverterMm2 : undefined);

/** A part before its breaker and its cable are chosen; `picked`: the size a person picked for it. */
function partAt(
  wiring: StudioWiring,
  part: PartWay,
  mine: readonly AcSource[],
  picked: number | undefined,
  facts: WiringMarketFacts,
): PartAt {
  const amps = ampsTogether(mine);
  const breakerA = breakerOf(facts.breaker, amps);
  const [first] = mine;
  // One of 1 phase alone, or all of them on a meter of 1 phase: there and back on two wires.
  const alone =
    mine.every(({ phases, phase }) => phases === 1 && phase === undefined) ||
    (mine.length === 1 && first?.phases === 1);
  const three = mine.find(({ phases }) => phases === 3)?.volts ?? supplyVolts(3, facts.supply);
  const volts = alone && first !== undefined ? first.volts : three;
  const work: CableWork = {
    carryA: breakerA ?? amps * facts.breaker.times,
    // It lies on a hot roof only where it starts at something there; else on walls and in the ground.
    heatC: wiring.air.hotC + (onRoof(wiring, part) ? facts.strings.riseFrameC : 0),
    percentPerOhm: percentPerOhm(amps, volts) * (alone ? 1 : ROOT_3),
    metres: part.lossM * SPARE_TIMES * (alone ? 2 : 1),
  };
  const list = partList(part.goes, facts);
  const pick = (picked === undefined ? cableFor(list, work) : null) ?? pickOf(list, picked ?? 0);
  // A terminal takes no more of them than it must, but for a second one.
  const besideMost = part.goes === 'to_board' ? Math.max(2, pick.sideBySide) : pick.sideBySide * 2;
  return { part, amps, breakerA, work, list, pick, besideMost, byHand: picked !== undefined };
}

/** Every part of the grid's side, the lines of small inverters among them, with its breaker and its cable. */
export function gridPartsOf(
  wiring: StudioWiring,
  { grid, strings }: Pick<WiringCables, 'grid' | 'strings'>,
  facts: WiringMarketFacts,
): readonly GridPart[] {
  const sources = acSourcesOf(wiring, facts.supply);
  const picked = new Map((wiring.bends ?? []).map(({ cable, mm2 }) => [cable, mm2]));
  const lines = strings.flatMap(({ string, box, metres, ends: [down] }): PartWay[] => {
    if (box !== null || down === undefined) return [];
    const downM = wayLengthM(down);
    const cable = cableNameOf({ of: 'string', string });
    return [{ cable, goes: 'to_board', from: [string], metres, lossM: (metres + downM) / 2 }];
  });
  const ways = grid.map((part): PartWay => ({ ...part, lossM: part.metres }));
  const parts = [...lines, ...ways].map((part) => {
    const mine = sources.filter(({ id }) => part.from.includes(id));
    return partAt(wiring, part, mine, picked.get(part.cable), facts);
  });
  thickened(parts, sources, facts.loss.acPercent);
  const { most, losers } = waysLost(parts, sources, facts.loss.acPercent);
  return parts.map((each): GridPart => {
    const { part, amps, breakerA, work, list, pick } = each;
    const { cable, goes, from } = part;
    const state = !carriesIt(list, pick, work) ? 'cannot' : losers.has(each) ? 'loses' : 'good';
    return {
      ...{ cable, goes, from, amps, breakerA, pick, state },
      metres: part.metres * SPARE_TIMES,
      lossPercent: lossPercent(list, pick, work),
      wayLossPercent: most.get(each) ?? 0,
      ...{ hotKind: needsHotKind(list, work.heatC), heatC: work.heatC },
      carriesA: carriedA(list, pick, work.heatC),
    };
  });
}

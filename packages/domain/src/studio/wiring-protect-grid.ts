import type { SupplyRules, WiringMarketFacts } from '../format/wiring-facts';
import type { GridCable } from './cables';
import { type StudioWiring, WIRING_PHASES, type WiringPhase } from './wiring';
import {
  breakerOf,
  type CablePick,
  type CableWork,
  cableFor,
  carriesIt,
  lossPercent,
  needsHotKind,
  percentPerOhm,
  thicker,
} from './wiring-cable-size';
import { type BoxId, type CableName, cableNameOf } from './wiring-ids';
import type { BoxLoad } from './wiring-reads';

/**
 * The grid's side of a wiring (`T-M05-006`): the amps of each inverter and of several together, the
 * breaker of each part of the way, and its cable. A cable always carries its breaker, and the whole way
 * from an inverter to where solar joins loses no more than the market allows.
 */

/** Whether a cable is right: it `loses` too much, which only warns, or it `cannot` carry its breaker. */
export type CableState = 'good' | 'loses' | 'cannot';

/** One part of the way from the inverters to where solar joins. */
export interface GridPart {
  readonly cable: CableName;
  readonly goes: GridCable['goes'];
  readonly boxes: readonly BoxId[];
  /** With the spare that is bought. */
  readonly metres: number;
  /** The most that flows, on the phase that carries the most. */
  readonly amps: number;
  /** `null`: more than any breaker of the list. */
  readonly breakerA: number | null;
  readonly pick: CablePick;
  readonly lossPercent: number;
  /** It lies where only a cable made for 90 °C may lie. */
  readonly hotKind: boolean;
  readonly state: CableState;
}

const W_PER_KW = 1000;
const ROOT_3 = Math.sqrt(3);
/** Bought for each metre of way: the ends, and what is cut off. */
export const SPARE_TIMES = 1.1;
const HAIR = 1e-9;

/** The volts an inverter gives into: its own, or the supply's of its phases. */
const voltsOf = ({ spec }: Pick<BoxLoad, 'spec'>, { shapes }: SupplyRules): number => {
  const phases = spec?.phases ?? 3;
  return (
    spec?.acV ?? shapes.find((shape) => shape.phases === phases)?.volts ?? shapes[0]?.volts ?? 1
  );
};

/** The volts between two phases of the supply: what several inverters on three phases give into. */
const threePhaseVolts = (loads: readonly BoxLoad[], supply: SupplyRules): number => {
  const one = loads.find(({ spec }) => spec?.phases === 3);
  return one !== undefined ? voltsOf(one, supply) : voltsOf({ spec: null }, supply);
};

/** The largest amps an inverter gives; from its kW where the datasheet does not say. */
export function boxAmps(box: Pick<BoxLoad, 'spec'>, supply: SupplyRules): number {
  const { spec } = box;
  if (spec === null) return 0;
  const watt = (spec.acKw ?? 0) * W_PER_KW;
  return spec.maxAcA ?? watt / (voltsOf(box, supply) * (spec.phases === 1 ? 1 : ROOT_3));
}

/** The amps of several inverters on one cable: added for each phase, and the largest phase counts. */
export function ampsTogether(boxes: readonly BoxLoad[], supply: SupplyRules): number {
  const on = new Map<WiringPhase, number>(WIRING_PHASES.map((phase) => [phase, 0]));
  for (const load of boxes) {
    const amps = boxAmps(load, supply);
    const { phase } = load.box;
    for (const each of phase === undefined ? WIRING_PHASES : [phase]) {
      on.set(each, (on.get(each) ?? 0) + amps);
    }
  }
  return Math.max(...on.values());
}

const nameOf = ({ goes, boxes: [first] }: GridCable): CableName =>
  goes === 'to_meter' || first === undefined
    ? 'meter'
    : cableNameOf({ of: goes === 'to_board' ? 'box' : 'board', box: first });

/** A part of the way while its cable is chosen. */
interface PartAt {
  readonly part: GridCable;
  readonly name: CableName;
  readonly amps: number;
  readonly breakerA: number | null;
  readonly work: CableWork;
  readonly byHand: boolean;
  pick: CablePick;
}

/** The whole way of a box: every part its power goes through. */
const wayOf = (parts: readonly PartAt[], box: BoxId) =>
  parts.filter(({ part }) => part.boxes.includes(box));

/**
 * Takes the next size, one part at a time, where a box's whole way loses too much: the part that loses
 * the most first. A size a person picked stays.
 */
function thickened(
  parts: readonly PartAt[],
  boxes: readonly BoxId[],
  facts: WiringMarketFacts,
): void {
  const lossOf = ({ pick, work }: PartAt) => lossPercent(facts.acCable, pick, work);
  for (const box of boxes) {
    const way = wayOf(parts, box);
    for (;;) {
      const sum = way.reduce((total, part) => total + lossOf(part), 0);
      if (sum <= facts.loss.acPercent + HAIR) break;
      const [worst] = way
        .filter(({ byHand, pick }) => !byHand && thicker(facts.acCable, pick) !== null)
        .sort((a, b) => lossOf(b) - lossOf(a));
      const next = worst === undefined ? null : thicker(facts.acCable, worst.pick);
      if (worst === undefined || next === null) break;
      worst.pick = next;
    }
  }
}

const onRoof = ({ goes }: GridCable, loads: readonly BoxLoad[]): boolean =>
  goes !== 'to_meter' && loads.some(({ box }) => box.place.on === 'roof');

/** Every part of the grid's side, with its breaker and its cable. */
export function gridPartsOf(
  wiring: Pick<StudioWiring, 'bends' | 'air'>,
  loads: readonly BoxLoad[],
  grid: readonly GridCable[],
  facts: WiringMarketFacts,
): readonly GridPart[] {
  const byId = new Map(loads.map((load) => [load.box.id, load]));
  const picked = new Map((wiring.bends ?? []).map(({ cable, mm2 }) => [cable, mm2]));
  const parts = grid.map((part): PartAt => {
    const mine = part.boxes.flatMap((id) => byId.get(id) ?? []);
    const amps = ampsTogether(mine, facts.supply);
    const breakerA = breakerOf(facts.breaker, amps);
    const onePhase = mine.every(({ spec, box }) => spec?.phases === 1 && box.phase === undefined);
    const alone = onePhase || (mine.length === 1 && mine[0]?.spec?.phases === 1);
    const [first] = mine;
    const volts =
      alone && first !== undefined
        ? voltsOf(first, facts.supply)
        : threePhaseVolts(mine, facts.supply);
    const work: CableWork = {
      carryA: breakerA ?? amps * facts.breaker.times,
      // It lies on a hot roof only where it starts at an inverter there; else on walls and in the ground.
      heatC: wiring.air.hotC + (onRoof(part, mine) ? facts.strings.riseFrameC : 0),
      percentPerOhm: percentPerOhm(amps, volts) * (alone ? 1 : ROOT_3),
      metres: part.metres * SPARE_TIMES * (alone ? 2 : 1),
    };
    const name = nameOf(part);
    const mm2 = picked.get(name);
    const own = cableFor(facts.acCable, work) ?? { mm2: 0, sideBySide: 1 };
    const pick = mm2 === undefined ? own : { mm2, sideBySide: 1 };
    return { ...{ part, name, amps, breakerA, work, pick }, byHand: mm2 !== undefined };
  });
  thickened(
    parts,
    loads.map(({ box }) => box.id),
    facts,
  );
  const lossOfWay = new Map(
    loads.map(({ box }) => [
      box.id,
      wayOf(parts, box.id).reduce(
        (sum, { pick, work }) => sum + lossPercent(facts.acCable, pick, work),
        0,
      ),
    ]),
  );
  return parts.map(({ part, name, amps, breakerA, work, pick }): GridPart => {
    const most = Math.max(0, ...part.boxes.map((id) => lossOfWay.get(id) ?? 0));
    const state = !carriesIt(facts.acCable, pick, work)
      ? 'cannot'
      : most > facts.loss.acPercent + HAIR
        ? 'loses'
        : 'good';
    return {
      ...{ cable: name, goes: part.goes, boxes: part.boxes, amps, breakerA, pick, state },
      metres: part.metres * SPARE_TIMES,
      lossPercent: lossPercent(facts.acCable, pick, work),
      hotKind: needsHotKind(facts.acCable, work.heatC),
    };
  });
}

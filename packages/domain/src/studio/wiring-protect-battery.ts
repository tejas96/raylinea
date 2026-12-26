import type { WiringMarketFacts } from '../format/wiring-facts';
import type { BatteryCable, WiringCables } from './cables';
import type { StudioWiring, WiredBattery } from './wiring';
import { batteryAt } from './wiring-battery';
import {
  breakerOf,
  type CablePick,
  type CableWork,
  cableFor,
  carriesIt,
  copperOf,
  losesTooMuch,
  lossPercent,
  needsHotKind,
  percentPerOhm,
  pickOf,
} from './wiring-cable-size';
import { type BoxId, type CableName, cableNameOf } from './wiring-ids';
import { type CableState, SPARE_TIMES } from './wiring-protect-grid';

/**
 * The cable from a battery to a hybrid's port, with its fuse. A battery works at few volts, so
 * its amps are many and its cable is the thickest of a house. One on the AC side is a source among the
 * others (`wiring-sources.ts`).
 */

/** A battery's cable to its inverter. */
export interface BatteryWork {
  readonly box: BoxId;
  readonly amps: number;
  /** The datasheet does not say: worked out from its kW at its lowest volts. */
  readonly guessed: boolean;
  /** `inside`: the battery has it. `null`: more than any of the list. */
  readonly fuseA: number | 'inside' | null;
  /** Plus and minus together, with the spare that is bought. */
  readonly metres: number;
  readonly pick: CablePick;
  readonly lossPercent: number;
  /** It lies where only a cable made for 90 °C may lie. */
  readonly hotKind: boolean;
  readonly cable: CableName;
  readonly state: CableState;
  /** So thick that the inverter's battery port may not take it: no datasheet of ours says how much it does. */
  readonly askPort: boolean;
}

/** From this much copper on each pole: a port for 100 A may take 35 mm² at most (GoodWe's ES manual). */
const ASK_PORT_MM2 = 50;

const W_PER_KW = 1000;

/** The largest amps on a battery's cable: what all its units push, and never more than the port takes. */
function batteryAmps(
  { spec, count }: Pick<WiredBattery, 'spec' | 'count'>,
  portA: number,
): { readonly amps: number; readonly lowV: number; readonly guessed: boolean } | null {
  const lowV = spec.minV ?? spec.nominalV;
  if (lowV == null) return null;
  const one = spec.maxA ?? (spec.powerKw == null ? null : (spec.powerKw * W_PER_KW) / lowV);
  return one === null
    ? null
    : { amps: Math.min(one * count, portA), lowV, guessed: spec.maxA == null };
}

/** The most amps the port of an inverter takes. */
function portAmps({ boxes, models }: StudioWiring, box: BoxId): number {
  const model = boxes.find(({ id }) => id === box)?.model;
  const spec = models.find(({ id }) => id === model)?.spec;
  const port = spec?.kind === 'inverter' ? spec.battery : null;
  return port?.maxA ?? Number.POSITIVE_INFINITY;
}

/** The cable of one battery, there and back, with the fuse or the breaker at the battery. */
function workedOf(
  wiring: StudioWiring,
  battery: WiredBattery,
  { box, metres: wayM }: BatteryCable,
  { breaker, acCable, loss, strings }: WiringMarketFacts,
): BatteryWork | null {
  const found = batteryAmps(battery, portAmps(wiring, box));
  if (found === null) return null;
  const { amps, lowV, guessed } = found;
  const size = breakerOf(breaker, amps);
  const metres = wayM * 2 * SPARE_TIMES;
  const work: CableWork = {
    carryA: size ?? amps * breaker.times,
    heatC: wiring.air.hotC + (battery.place.on === 'roof' ? strings.riseFrameC : 0),
    percentPerOhm: percentPerOhm(amps, lowV),
    metres,
  };
  const name = cableNameOf({ of: 'battery', joins: box });
  const mm2 = wiring.bends?.find(({ cable }) => cable === name)?.mm2;
  const list = copperOf(acCable);
  const pick = mm2 === undefined ? cableFor(list, work, loss.batteryPercent) : pickOf(list, mm2);
  if (pick === null) return null;
  const lost = lossPercent(list, pick, work);
  const good = losesTooMuch(lost, loss.batteryPercent) ? 'loses' : 'good';
  return {
    ...{ box, amps, guessed, metres, pick, lossPercent: lost },
    fuseA: battery.spec.dcBreaker === 'yes' ? 'inside' : size,
    ...{ cable: name, hotKind: needsHotKind(list, work.heatC) },
    state: carriesIt(list, pick, work) ? good : 'cannot',
    askPort: pick.mm2 * pick.sideBySide >= ASK_PORT_MM2,
  };
}

/** The cable of every battery on a hybrid's port. */
export function batteriesWorked(
  wiring: StudioWiring,
  { batteries }: Pick<WiringCables, 'batteries'>,
  facts: WiringMarketFacts,
): readonly BatteryWork[] {
  return batteries.flatMap((cable) => {
    const battery = batteryAt(wiring, cable.box);
    const work = battery === null ? null : workedOf(wiring, battery, cable, facts);
    return work === null ? [] : [work];
  });
}

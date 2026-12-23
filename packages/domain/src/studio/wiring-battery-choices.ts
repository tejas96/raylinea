import type {
  BatteryFacts,
  InverterModel,
  StudioWiring,
  WiredBattery,
  WirePlace,
  WiringPhase,
} from './wiring';
import {
  type Backup,
  backupOf,
  batteryAt,
  batteryHoldsKwh,
  batteryRefuses,
  batterySet,
  onAcSide,
} from './wiring-battery';
import type { BoxId } from './wiring-ids';
import { leastPhase, phasesOn } from './wiring-phases';
import type { CatalogInverter } from './wiring-shapes';

/**
 * Which batteries of the catalog a person may pick for an inverter (`T-M05-006`). One that works with
 * neither this inverter nor a hybrid of the catalog is not among them: nobody could use it.
 */

/** A battery of the company's catalog; `key` is what the page knows it by. */
export interface CatalogBattery extends Pick<WiredBattery, 'item' | 'brand' | 'model' | 'spec'> {
  readonly key: string;
}

/** So many units of a battery, and what they do. */
export interface BatteryOffer {
  readonly key: string;
  readonly count: number;
  /** What comes out of them all; `null` while the datasheet does not say. */
  readonly kwh: number | null;
  /** `null`: the house still goes dark in a power cut. */
  readonly backup: Backup | null;
  /** The hybrid it needs, by its key in the catalog; `null`: it works with the inverter that stands. */
  readonly hybrid: string | null;
}

/** So many units of a battery of the catalog. */
export type BatteryPick = Pick<BatteryOffer, 'key' | 'count'>;

export interface BatteriesAsk {
  readonly batteries: readonly CatalogBattery[];
  /** The inverter the person looks at. */
  readonly box: Pick<InverterModel, 'brand' | 'spec'> | null;
  /** The hybrids of the catalog that this roof can feed, the best first. */
  readonly hybrids: readonly CatalogInverter[];
  readonly phases: 1 | 3;
  readonly solarKw: number;
  /** It must run the house for so long, off the street line; 0: as few units as there can be. */
  readonly leastHours: number;
}

/** A night without the sun: what a battery holds alone where no line comes. */
export const NIGHT_HOURS = 8;

/** The most units that one inverter takes. */
const mostUnits = ({ maxModules }: BatteryFacts): number => maxModules ?? UNITS_ELSE;
const UNITS_ELSE = 4;

/** Whether an inverter runs a house with no line: it has a port, and a battery of the catalog works on it. */
export const runsAlone = (
  model: Pick<InverterModel, 'brand' | 'spec'>,
  batteries: readonly CatalogBattery[],
  phases: 1 | 3,
): boolean =>
  batteries.some(
    ({ spec }) =>
      !onAcSide(spec) &&
      batteryRefuses(spec, model, phases) === null &&
      backupOf({ spec, count: 1 }, model, { phases, solarKw: 0 }) !== null,
  );

/**
 * Whether another model may take the place of the inverters that stand: their batteries work on it, and in a
 * house that no line comes to it runs with one. A battery on the AC side works beside any.
 */
export const keepsBatteries = (
  { batteries = [], grid }: Pick<StudioWiring, 'batteries' | 'grid'>,
  model: Pick<InverterModel, 'brand' | 'spec'>,
  phases: 1 | 3,
): boolean => {
  const { spec: facts } = model;
  const runs = facts.kind === 'inverter' && facts.battery != null && (facts.backupKw ?? 0) > 0;
  return (
    (grid !== 'none' || runs) &&
    batteries.every(
      ({ joins, spec }) => joins === 'ac' || batteryRefuses(spec, model, phases) === null,
    )
  );
};

/** What so many units give beside an inverter. */
export function batteryOffered(
  { key, spec }: CatalogBattery,
  count: number,
  hybrid: CatalogInverter | null,
  { box, phases, solarKw }: Pick<BatteriesAsk, 'box' | 'phases' | 'solarKw'>,
): BatteryOffer {
  return {
    ...{ key, count },
    kwh: batteryHoldsKwh({ spec, count }),
    backup: backupOf({ spec, count }, hybrid ?? box, { phases, solarKw }),
    hybrid: hybrid?.key ?? null,
  };
}

/** One that leaves the house dark in a power cut comes last, and before it one that needs another inverter. */
const restOf = ({ backup, hybrid }: BatteryOffer): number =>
  (backup === null ? 2 : 0) + (hybrid === null ? 0 : 1);

/** Each battery that can be used here, with as few units as the hours need. */
export function batteryOffersOf(ask: BatteriesAsk): readonly BatteryOffer[] {
  const { batteries, box, hybrids, phases, leastHours } = ask;
  const offers = batteries.flatMap((battery): BatteryOffer[] => {
    const fits = batteryRefuses(battery.spec, box, phases) === null;
    const hybrid = fits
      ? null
      : hybrids.find((each) => batteryRefuses(battery.spec, each, phases) === null);
    if (hybrid === undefined) return [];
    const each = batteryOffered(battery, 1, hybrid, ask);
    if (leastHours === 0) return [each];
    for (let count = 1; count <= mostUnits(battery.spec); count++) {
      const some = batteryOffered(battery, count, hybrid, ask);
      if ((some.backup?.hours ?? 0) >= leastHours) return [some];
    }
    return [];
  });
  return [...offers].sort((a, b) => restOf(a) - restOf(b));
}

/** Twice as many units of an offer; `null` where the inverter takes no more. */
export function batteryTwice(offer: BatteryOffer, ask: BatteriesAsk): BatteryOffer | null {
  const battery = ask.batteries.find(({ key }) => key === offer.key);
  const count = offer.count * 2;
  if (battery === undefined || count > mostUnits(battery.spec)) return null;
  const hybrid = ask.hybrids.find(({ key }) => key === offer.hybrid) ?? null;
  return batteryOffered(battery, count, hybrid, ask);
}

/** The phase that carries the least beside the battery that goes. */
const freePhase = (wiring: StudioWiring): WiringPhase =>
  leastPhase(phasesOn(batterySet(wiring, 'ac', null)));

/** So many units of a battery as the design keeps them: on the inverter's port, or on the grid's side. */
export function batteryWired(
  wiring: StudioWiring,
  { key: _key, ...battery }: CatalogBattery,
  {
    count,
    box,
    phases,
  }: { readonly count: number; readonly box: BoxId | null; readonly phases: 1 | 3 },
  place: WirePlace,
): WiredBattery {
  const ac = box === null || onAcSide(battery.spec);
  const onOne = ac && phases === 3 && battery.spec.phases === 1;
  const phase = onOne ? (batteryAt(wiring, 'ac')?.phase ?? freePhase(wiring)) : undefined;
  return {
    ...battery,
    ...{ count, joins: ac ? 'ac' : { box }, place, setBy: 'person' },
    ...(phase === undefined ? {} : { phase }),
  };
}

/** The battery that a card is about: the inverter's own, or the one at the AC board; `null`: of small ones alone. */
export const batteryNow = (wiring: StudioWiring, box: BoxId | null): WiredBattery | null =>
  (box === null ? null : batteryAt(wiring, box)) ?? batteryAt(wiring, 'ac');

/** The wiring with another battery at an inverter, or none: it had one of its own, or the one at the AC board. */
export function batteryChosen(
  wiring: StudioWiring,
  box: BoxId | null,
  battery: WiredBattery | null,
): StudioWiring {
  const at = box === null || batteryAt(wiring, box) === null ? 'ac' : box;
  const without = batterySet(wiring, at, null);
  if (battery === null) return without;
  return batterySet(without, battery.joins === 'ac' ? 'ac' : battery.joins.box, battery);
}

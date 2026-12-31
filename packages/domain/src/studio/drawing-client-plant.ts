import { PHASE_COUNT } from '../format/supply-phase';
import type { LineFactsAsk } from './drawing-line-facts';
import type { BatteryRuns, ClientPlant } from './drawing-safety-words';
import type { StudioSite } from './site';
import type { FactTold } from './weather-shown';
import type { InverterModel, WiredBattery } from './wiring';
import { backupOf, batteryHoldsKwh, onAcSide } from './wiring-battery';
import type { WiringParts } from './wiring-parts';
import { otherSupplies } from './wiring-shutdown';

/** What the customer's page is made from. */

export interface ClientAsk extends LineFactsAsk {
  readonly site: StudioSite;
  readonly parts: WiringParts;
  readonly yearKwh: FactTold<number>;
}

/** What stands beside the house. */
export function plantOf({ wired, parts }: ClientAsk): ClientPlant {
  const others = otherSupplies(wired);
  const device = parts.cases.some(({ kind }) => kind === 'controller');
  return {
    ...others,
    outKw: others.grid ? (wired.wiring.exportKw ?? null) : 0,
    heldBack: others.generator === true && device,
  };
}

/** Whether the datasheets leave out what decides if a battery gives power by itself. */
const isSilent = ({ spec }: WiredBattery, box: InverterModel | null): boolean =>
  spec.powerKw == null ||
  (onAcSide(spec)
    ? spec.backupSwitch == null
    : box?.spec.kind === 'inverter' && box.spec.backupKw == null);

/** What all batteries do together with no grid; `null`: they do not run the house. */
export function batteryRunsOf({ wired, site }: ClientAsk): BatteryRuns | 'unknown' | null {
  const { wiring, read } = wired;
  const phases = site.supplyPhase === null ? 3 : PHASE_COUNT[site.supplyPhase];
  const all = (wiring.batteries ?? []).map((battery) => {
    const { joins } = battery;
    const box = joins === 'ac' ? null : read.boxes.find((load) => load.box.id === joins.box);
    const model = box?.model ?? null;
    const runs = backupOf(battery, model, { phases, solarKw: read.acKw });
    return { battery, runs, silent: isSilent(battery, model) };
  });
  if (all.some(({ silent }) => silent)) return 'unknown';
  const held = all.flatMap(({ battery, runs }) => (runs === null ? [] : [{ battery, ...runs }]));
  if (held.length === 0) return null;
  const noSize = held.some(({ battery }) => batteryHoldsKwh(battery) === null);
  const sunUnknown = held.some(
    ({ battery: { spec } }) => onAcSide(spec) && spec.maxSolarKw == null,
  );
  return {
    kw: held.reduce((sum, { kw }) => sum + kw, 0),
    hours: noSize ? null : held.reduce((sum, { hours }) => sum + hours, 0),
    onePhase: site.supplyPhase !== null && held.every(({ onePhase }) => onePhase),
    sunOff: sunUnknown ? null : held.some(({ sunOff }) => sunOff),
  };
}

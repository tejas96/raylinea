import type { StudioDocument } from './document';
import type { BatteryFacts, StudioWiring, WiredBattery, WiredBox } from './wiring';
import { backupOf, batteryRefuses } from './wiring-battery';
import { BATTERY_FAULTS, type BatteryFault, type WiringFault } from './wiring-fault-kinds';
import type { BoxId } from './wiring-ids';
import { type BoxPlaceRead, SUNNY_HOURS } from './wiring-place-read';
import type { WiringRead } from './wiring-reads';
import { onBoxesOf } from './wiring-things';

/** What is wrong with the batteries of a wiring (`T-M05-006`), and whether a case may stand in the rain. */

/** Rain and dust stay out of a case from this one on. */
const OUTDOOR_IP = 65;

/** Whether an inverter may stand in the rain: its datasheet says so, or its case is tight enough. */
export function madeForOutside(spec: Pick<BatteryFacts, 'outdoor' | 'ip'> | null): boolean {
  if (spec === null || spec.outdoor === 'yes') return true;
  // A silent datasheet with no case number tells nothing: the step never blocks on that alone.
  return spec.outdoor === 'no' ? false : spec.ip == null || spec.ip >= OUTDOOR_IP;
}

export const inRoom = (place: WiredBox['place']): boolean =>
  place.on === 'inside' || (place.on === 'ground' && place.room === true);

export interface BatteryFaultsAsk {
  readonly document: StudioDocument;
  readonly wiring: StudioWiring;
  readonly read: WiringRead;
  /** The place of each battery, by what it joins. */
  readonly batteries: ReadonlyMap<BoxId | 'ac', BoxPlaceRead>;
  readonly supply: { readonly phases: 1 | 3 | null };
}

/** The worst thing about a battery; `null`: nothing. */
function batteryFault(
  { read, batteries, supply }: BatteryFaultsAsk,
  { spec, joins, place }: WiredBattery,
  overWalks: ReadonlySet<BoxId | 'ac'>,
): BatteryFault | null {
  const key = joins === 'ac' ? joins : joins.box;
  const model = read.boxes.find(({ box }) => box.id === key)?.model ?? null;
  const at = batteries.get(key);
  const outside = !inRoom(place);
  const is: Record<BatteryFault, boolean> = {
    gone: at?.gone === true,
    blocked: (at?.refused ?? null) !== null || overWalks.has(key),
    no_fit: batteryRefuses(spec, model, supply.phases ?? 3) !== null,
    indoors: outside && !madeForOutside(spec),
    in_sun: outside && at !== undefined && at.hours > SUNNY_HOURS,
  };
  return BATTERY_FAULTS.find((fault) => is[fault]) ?? null;
}

/** Whether a house off the grid has no battery that gives it power by itself. */
function goesDark({ wiring, read, supply }: BatteryFaultsAsk): boolean {
  const { batteries = [], grid, boxes, strings } = wiring;
  if (grid !== 'none' || (boxes.length === 0 && strings.length === 0)) return false;
  return batteries.every((battery) => {
    const { joins } = battery;
    const at = joins === 'ac' ? null : read.boxes.find(({ box }) => box.id === joins.box);
    return (
      backupOf(battery, at?.model ?? null, { phases: supply.phases ?? 3, solarKw: 0 }) === null
    );
  });
}

/** What is wrong with the batteries, and with a house off the grid that none of them feeds. */
export function batteryFaults(ask: BatteryFaultsAsk): readonly WiringFault[] {
  const { batteries = [] } = ask.wiring;
  const none: readonly WiringFault[] = goesDark(ask) ? [{ kind: 'no_battery' }] : [];
  if (batteries.length === 0) return none;
  const overWalks = new Set(
    onBoxesOf(ask.document).flatMap(({ thing, what }) =>
      what === 'walkway' && thing.of === 'battery' ? [thing.joins] : [],
    ),
  );
  const faults = batteries.flatMap((battery): readonly WiringFault[] => {
    const fault = batteryFault(ask, battery, overWalks);
    if (fault === null) return [];
    const joins = battery.joins === 'ac' ? battery.joins : battery.joins.box;
    const on = ask.read.boxes.find(({ box }) => box.id === joins)?.nth ?? null;
    return [{ kind: 'battery', on, joins, fault }];
  });
  return [...none, ...faults];
}

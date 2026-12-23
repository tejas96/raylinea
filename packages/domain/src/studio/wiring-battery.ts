import type { StudioDocument } from './document';
import type { BatteryFacts, InverterModel, StudioWiring, WiredBattery } from './wiring';
import type { BoxId } from './wiring-ids';
import type { StandSize } from './wiring-stand-size';

/**
 * A battery beside the inverters of a design (`T-M05-006`): whether it works with one, what still runs in a
 * power cut, and the ground it takes. Its cable and its fuse are `wiring-protect-battery.ts`'s.
 */

/** Why a battery does not work with an inverter, or with the meter of a site. */
export type BatteryRefusal =
  /** It needs an inverter with a battery port. */
  | 'needs_hybrid'
  /** Its volts are outside those of the port. */
  | 'other_volts'
  /** Its datasheet names inverters of other brands. */
  | 'other_brand'
  /** It has 3 phases, and the meter has one. */
  | 'other_phases'
  | 'no_sheet';

export const onAcSide = ({ side }: Pick<BatteryFacts, 'side'>): boolean => side === 'ac';

const named = (text: string): string => text.trim().toLowerCase();

/** Whether a datasheet names a brand among those with a comma between them; one that names none takes any. */
export function worksWith(brands: string | null | undefined, brand: string): boolean {
  const all = (brands ?? '')
    .split(',')
    .map(named)
    .filter((each) => each !== '');
  return all.length === 0 || all.includes(named(brand));
}

/** Its volts from empty to full; the nominal ones where the datasheet says no more. */
function voltsOf({ minV, maxV, nominalV }: BatteryFacts): readonly [number, number] | null {
  const [from, to] = [minV ?? nominalV, maxV ?? nominalV];
  return from == null || to == null ? null : [from, to];
}

/** Why a battery does not work beside `box`; `null`: it does. One on the AC side works beside any inverter. */
export function batteryRefuses(
  battery: BatteryFacts,
  box: Pick<InverterModel, 'brand' | 'spec'> | null,
  phases: 1 | 3,
): BatteryRefusal | null {
  if (onAcSide(battery)) return battery.phases === 3 && phases === 1 ? 'other_phases' : null;
  const port = box?.spec.kind === 'inverter' ? box.spec.battery : null;
  if (box === null || port == null) return 'needs_hybrid';
  const volts = voltsOf(battery);
  if (volts === null) return 'no_sheet';
  if (volts[0] < port.minV || volts[1] > port.maxV) return 'other_volts';
  return worksWith(battery.worksWith, box.brand) ? null : 'other_brand';
}

/** What still runs in a power cut. */
export interface Backup {
  readonly kw: number;
  /** For lights, fans and a fridge: a load of 1 kW. */
  readonly hours: number;
  /** A 1-phase battery in a 3-phase house: only one phase has light. */
  readonly onePhase: boolean;
  /** The sun inverters stay off: the battery cannot hold ones of that size. */
  readonly sunOff: boolean;
}

/** Of a battery's energy this much comes out at the socket. */
const OUT_SHARE = 0.9;
const HAIR = 1e-9;

/**
 * What a battery runs in a power cut; `null`: the house goes dark, for want of a switch that cuts it off
 * the street line, or of an inverter that runs without the street.
 */
export function backupOf(
  { spec, count }: Pick<WiredBattery, 'spec' | 'count'>,
  box: Pick<InverterModel, 'spec'> | null,
  site: { readonly phases: 1 | 3; readonly solarKw: number },
): Backup | null {
  const all = (spec.powerKw ?? 0) * count;
  const ac = onAcSide(spec);
  const inverterKw = box?.spec.kind === 'inverter' ? (box.spec.backupKw ?? 0) : 0;
  const switched = spec.backupSwitch === 'inside' || spec.backupSwitch === 'separate';
  const kw = ac ? (switched ? all : 0) : Math.min(all, inverterKw);
  if (kw <= 0) return null;
  const phases = ac ? spec.phases : box?.spec.phases;
  return {
    kw,
    hours: Math.floor((spec.usableKwh ?? 0) * count * OUT_SHARE + HAIR),
    onePhase: site.phases === 3 && phases === 1,
    sunOff: ac && site.solarKw > (spec.maxSolarKw ?? 0) + HAIR,
  };
}

const MM = 1000;
/** A battery whose datasheet gives no size. */
const UNIT_ELSE = { wideM: 0.45, highM: 0.5, deepM: 0.2 };
/** Units stand on each other up to here, then beside each other. */
const STACK_MOST_M = 1.6;
const CLEAR_M = 0.3;

/** What so many units take on the floor: on each other as high as a person reaches, then side by side. */
export function batterySizeOf({ spec, count }: Pick<WiredBattery, 'spec' | 'count'>): StandSize {
  const metres = (mm: number | null | undefined, or: number) => (mm == null ? or : mm / MM);
  const unit = {
    wideM: metres(spec.widthMm, UNIT_ELSE.wideM),
    highM: metres(spec.heightMm, UNIT_ELSE.highM),
    deepM: metres(spec.depthMm, UNIT_ELSE.deepM),
  };
  const high = Math.min(count, Math.max(1, Math.floor(STACK_MOST_M / unit.highM)));
  return {
    wideM: unit.wideM * Math.ceil(count / high),
    highM: unit.highM * high,
    deepM: unit.deepM,
    sideM: metres(spec.clearance?.sideMm, CLEAR_M),
    aboveM: metres(spec.clearance?.aboveMm, CLEAR_M),
    belowM: 0,
    onFloor: true,
  };
}

/** What all its units hold together, in kWh; `null` where the datasheet is silent. */
export const batteryHoldsKwh = ({
  spec,
  count,
}: Pick<WiredBattery, 'spec' | 'count'>): number | null =>
  spec.usableKwh == null ? null : spec.usableKwh * count;

/** The battery of an inverter, or the one on the AC side. */
export const batteryAt = (
  { batteries = [] }: Pick<StudioWiring, 'batteries'>,
  joins: BoxId | 'ac',
): WiredBattery | null =>
  batteries.find((each) => (each.joins === 'ac' ? 'ac' : each.joins.box) === joins) ?? null;

/** The wiring with a battery set, or with none, on one inverter or on the AC side. */
export function batterySet(
  wiring: StudioWiring,
  joins: BoxId | 'ac',
  battery: WiredBattery | null,
): StudioWiring {
  const { batteries: _was, ...rest } = wiring;
  const was = batteryAt(wiring, joins);
  const others = (wiring.batteries ?? []).filter((each) => each !== was);
  const now = battery === null ? others : [...others, battery];
  return now.length === 0 ? rest : { ...rest, batteries: now };
}

/**
 * An offer is of new inverters: the battery of an old one goes with it, one on the grid's side stays. For a
 * house that no line comes to, that one goes too, with the meter it stood beside.
 */
export function withoutTheirs(document: StudioDocument, offGrid: boolean): StudioDocument {
  const { wiring } = document;
  if (wiring === undefined) return document;
  const { batteries: _theirs, ...rest } = wiring;
  if (offGrid) {
    const { meter: _meter, joins: _joins, ...alone } = rest;
    return { ...document, wiring: alone };
  }
  const onGrid = batteryAt(wiring, 'ac');
  return { ...document, wiring: onGrid === null ? rest : { ...rest, batteries: [onGrid] } };
}

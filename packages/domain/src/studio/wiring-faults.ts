import type { CableTable } from '../format/wiring-facts';
import type { WiringCables } from './cables';
import type { StudioDocument } from './document';
import { type StudioWiring, WIRING_PHASES, type WiredBox, type WiringAir } from './wiring';
import { FAULT_KINDS, faultTone, type WiringFault } from './wiring-fault-kinds';
import { type CableName, cableNameOf } from './wiring-ids';
import { BIT_BIG_PERCENT, mostOnBox, type WiringRules } from './wiring-lengths';
import { type BoxPlaceRead, type NoPlace, SUNNY_HOURS } from './wiring-place-read';
import type { StringWork, WiringWorked } from './wiring-protect';
import { type BoxLoad, STRING_FAULTS, stringVoltsOf, type WiringRead } from './wiring-reads';
import { panelKey } from './wiring-runs';
import { supplyRefuses } from './wiring-supply';
import { BOX_FRONT_M, onBoxesOf } from './wiring-things';

/** What is wrong with a wiring as a whole (`T-M05-006`), the worst first (`wiring-fault-kinds.ts`). */

/** What the site's supply is, as the site keeps it; `null`: not told. */
export interface WiringSupply {
  readonly phases: 1 | 3 | null;
  readonly loadKw: number | null;
}

export interface FaultsAsk {
  readonly document: StudioDocument;
  readonly wiring: StudioWiring;
  readonly read: WiringRead;
  /** `null` while the cables are worked out. */
  readonly worked: WiringWorked | null;
  readonly places: ReadonlyMap<WiredBox['id'], BoxPlaceRead>;
  /** What the cables of this very wiring found no way for; `null` while they are worked out. */
  readonly lost: Pick<WiringCables, 'lost' | 'gridLost'> | null;
  /** The meter, or the panel where solar joins, is not there any more. */
  readonly meterGone: boolean;
  readonly supply: WiringSupply;
  /** The panels in shade for much of the day (`darkPanelsOf`). */
  readonly dark: ReadonlyMap<string, number>;
  readonly rules: WiringRules;
}

/** Rain and dust stay out of a case from this one on. */
const OUTDOOR_IP = 65;

/** Whether an inverter may stand in the rain: its datasheet says so, or its case is tight enough. */
export function madeForOutside(spec: BoxLoad['spec']): boolean {
  if (spec === null || spec.outdoor === 'yes') return true;
  // A silent datasheet with no case number tells nothing: the step never blocks on that alone.
  return spec.outdoor === 'no' ? false : spec.ip == null || spec.ip >= OUTDOOR_IP;
}

const inRoom = (place: WiredBox['place']): boolean =>
  place.on === 'inside' || (place.on === 'ground' && place.room === true);

function stringFaults({ read, lost }: FaultsAsk): readonly WiringFault[] {
  return read.strings.flatMap((each): readonly WiringFault[] => {
    const { nth, panels, faults, string } = each;
    const volts = stringVoltsOf(each);
    const [fault] = faults;
    return [
      ...(fault === undefined
        ? []
        : [{ kind: 'string' as const, string: nth, fault, panels: panels.length, volts }]),
      ...(lost?.lost.includes(string.id) ? [{ kind: 'no_way' as const, string: nth }] : []),
    ];
  });
}

/** The strings that some of their panels pull down: one all in shade has no better panel to lose. */
function shadeFaults({ read, dark }: FaultsAsk): readonly WiringFault[] {
  if (dark.size === 0) return [];
  return read.strings.flatMap(({ string, nth, panels }): readonly WiringFault[] => {
    if (string.shadeLeft === true) return [];
    const shares = panels.flatMap((panel) => dark.get(panelKey(panel)) ?? []);
    if (shares.length === 0 || shares.length === panels.length) return [];
    const lost = shares.reduce((sum, share) => sum + 1 - share, 0);
    const lessPercent = (lost / panels.length) * PERCENT;
    return [{ kind: 'shaded', string: nth, panels: shares.length, lessPercent }];
  });
}
const PERCENT = 100;

/** What is wrong with the place of an inverter. */
function placeFaults({ places, document }: FaultsAsk, load: BoxLoad): readonly WiringFault[] {
  const { box, nth, spec } = load;
  const place = places.get(box.id);
  const outside = !inRoom(box.place);
  const rain: readonly WiringFault[] =
    outside && !madeForOutside(spec) ? [{ kind: 'indoors', box: nth }] : [];
  if (place === undefined) return rain;
  if (place.gone) {
    return [{ kind: 'gone', box: nth, from: box.place.on === 'roof' ? 'roof' : 'wall' }];
  }
  const walkway = onBoxesOf(document).some((on) => on.box === box.id && on.what === 'walkway');
  const why: NoPlace | 'walkway' | null = place.refused ?? (walkway ? 'walkway' : null);
  return [
    ...(why === null ? [] : [{ kind: 'blocked' as const, box: nth, why }]),
    ...rain,
    ...place.warns.map((warn) =>
      warn === 'walk' ? { kind: warn, box: nth, underM: BOX_FRONT_M } : { kind: warn, box: nth },
    ),
    ...(outside && place.hours > SUNNY_HOURS
      ? [{ kind: 'in_sun' as const, box: nth, hours: place.hours }]
      : []),
  ];
}

/** What is wrong with what an inverter carries, and with how it joins the site's supply. */
function loadFaults({ read, supply, rules }: FaultsAsk, load: BoxLoad): readonly WiringFault[] {
  const { nth, spec, strings, percent, panelKw, over, inputs } = load;
  if (spec === null) return [];
  const { supply: rule } = rules.facts;
  const refused =
    supply.phases === null
      ? null
      : supplyRefuses(spec, { phases: supply.phases, kw: read.panelKw }, rule);
  const joins: Record<NonNullable<typeof refused>, WiringFault> = {
    three_phase: { kind: 'three_phase', box: nth },
    one_phase: { kind: 'one_phase', box: nth, underKw: rule.onePhaseBoxesUnderKw ?? 0 },
    other_volts: { kind: 'other_volts', box: nth, volts: spec.acV ?? 0 },
  };
  const { from, to } = rules.bandPercent ?? { from: 0, to: Number.POSITIVE_INFINITY };
  const guessed = inputs.find(({ input, strings: on }) => input.guessed && on.length > 0);
  const carries = (): readonly WiringFault[] => {
    if (strings.length === 0) return [{ kind: 'empty', box: nth }];
    if (over) {
      return [{ kind: 'over_panels', box: nth, panelKw, mostKw: mostOnBox(spec, rules).sheetKw }];
    }
    if (percent === null || (percent >= from && percent <= to)) return [];
    const big = percent < BIT_BIG_PERCENT ? 'too_big' : 'big';
    return [{ kind: percent > to ? 'full' : big, box: nth, percent }];
  };
  return [
    ...(refused === null ? [] : [joins[refused]]),
    ...carries(),
    ...(guessed === undefined
      ? []
      : [{ kind: 'guessed' as const, box: nth, amps: guessed.input.shortCircuitA }]),
  ];
}

function cableFaults({ worked, rules }: FaultsAsk): readonly WiringFault[] {
  if (worked === null) return [];
  const { dcCable, acCable } = rules.facts;
  const faultOf = (
    { cable, string }: { readonly cable: CableName; readonly string: number | null },
    { state, lossPercent, pick }: Pick<StringWork, 'state' | 'lossPercent' | 'pick'>,
    { sizes }: CableTable,
  ): readonly WiringFault[] => {
    if (state === 'good') return [];
    if (state === 'cannot') return [{ kind: 'thin_cable', cable, string }];
    const thickest = pick.mm2 === sizes.at(-1)?.mm2;
    return [{ kind: 'loses', cable, string, lossPercent, thickest }];
  };
  const strings = worked.strings.flatMap((work) => {
    const cable = cableNameOf({ of: 'string', string: work.string });
    return faultOf({ cable, string: work.nth }, work, dcCable);
  });
  // Past the largest breaker an engineer groups the inverters by transformer: no cable is at fault.
  const grid = worked.grid.flatMap((part) =>
    part.breakerA === null ? [] : faultOf({ cable: part.cable, string: null }, part, acCable),
  );
  return [...strings, ...grid];
}

/** The kW a power company counts against the load a site is allowed. */
export function countedKw({ panelKw, acKw }: WiringRead, { facts }: WiringRules): number {
  const { counts } = facts.powerCompany;
  return counts === 'panels' ? panelKw : counts === 'inverter' ? acKw : Math.max(panelKw, acKw);
}

/** How far the phases differ, in kW, where 1-phase inverters stand on a 3-phase meter. */
function phaseGapKw({ boxes }: WiringRead): number {
  const on = new Map(WIRING_PHASES.map((phase) => [phase, 0]));
  for (const { box, spec } of boxes) {
    if (box.phase !== undefined) on.set(box.phase, (on.get(box.phase) ?? 0) + (spec?.acKw ?? 0));
  }
  return Math.max(...on.values()) - Math.min(...on.values());
}

/** What the last panel adds: where the market lets it, it may pass the allowed load. */
const lastPanelKw = ({ panels }: StudioDocument): number =>
  Math.max(0, ...(panels?.kinds ?? []).map(({ spec }) => spec.watt ?? 0)) / W_PER_KW;
const W_PER_KW = 1000;

const guessedAir = ({ from }: WiringAir): boolean => from === 'far_station' || from === 'guess';

/** What is wrong with where the solar power joins the house. */
function meterFaults({ wiring, lost, meterGone }: FaultsAsk): readonly WiringFault[] {
  const of = wiring.joins === undefined ? 'meter' : 'joins';
  const place = wiring.joins ?? wiring.meter;
  if (meterGone && place !== undefined) {
    return [{ kind: 'meter_gone', of, from: place.on === 'roof' ? 'roof' : 'wall' }];
  }
  return lost?.gridLost === true ? [{ kind: 'no_way', string: null }] : [];
}

/** What is wrong with the site as a whole. */
function siteFaults(ask: FaultsAsk): readonly WiringFault[] {
  const { read, wiring, supply, rules, document } = ask;
  const { free } = read;
  const { supply: rule, shutOff, powerCompany } = rules.facts;
  const { loadKw, phases } = supply;
  const kw = countedKw(read, rules);
  const last = powerCompany.lastPanelMayPass ? lastPanelKw(document) : 0;
  // On a 1-phase meter all give into the one wire, whatever phase each was put on before.
  const gap = phases === 1 ? 0 : phaseGapKw(read);
  const out: WiringFault[] = [];
  if (free.length > 0) out.push({ kind: 'free', panels: free.length });
  const under = phases === 1 ? rule.onePhaseUnderKw : null;
  if (under !== null && kw >= under) out.push({ kind: 'one_phase_meter', kw, underKw: under });
  if (loadKw !== null && kw - last > loadKw) out.push({ kind: 'over_load', kw, loadKw });
  if (guessedAir(wiring.air)) {
    out.push({
      kind: 'cold_guess',
      coldC: wiring.air.coldC,
      km: wiring.air.station?.km ?? null,
    });
  }
  if (gap > rule.phaseGapMostKw) out.push({ kind: 'phase_gap', kw: gap });
  if (shutOff.eachPanel) out.push({ kind: 'shut_off' });
  if (rule.lowVoltageMostKw !== null && read.acKw > rule.lowVoltageMostKw) {
    out.push({ kind: 'transformer', mostKw: rule.lowVoltageMostKw });
  }
  return out;
}

/** Every fault of a wiring, the worst first: red ones, then those that only warn. */
export function wiringFaultsOf(ask: FaultsAsk): readonly WiringFault[] {
  const { read } = ask;
  const all = [
    ...stringFaults(ask),
    ...shadeFaults(ask),
    ...read.boxes.flatMap((load) => [...placeFaults(ask, load), ...loadFaults(ask, load)]),
    ...cableFaults(ask),
    ...meterFaults(ask),
    ...siteFaults(ask),
  ];
  const place = (fault: WiringFault) => {
    if (faultTone(fault) === 'red') return FAULT_KINDS.indexOf(fault.kind);
    // A string that only loses a little stands behind what holds the whole roof back.
    const kind = fault.kind === 'string' ? 'loses' : fault.kind;
    return FAULT_KINDS.length + FAULT_KINDS.indexOf(kind);
  };
  /** Among strings, one that breaks the inverter stands before one that is only not equal. */
  const within = (fault: WiringFault) =>
    fault.kind === 'string' ? STRING_FAULTS.indexOf(fault.fault) : 0;
  return all.sort((a, b) => place(a) - place(b) || within(a) - within(b));
}

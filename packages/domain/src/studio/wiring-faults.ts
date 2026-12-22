import type { StudioDocument } from './document';
import { type StudioWiring, WIRING_PHASES, type WiredBox, type WiringAir } from './wiring';
import { FAULT_KINDS, faultTone, type WiringFault } from './wiring-fault-kinds';
import { cableNameOf } from './wiring-ids';
import { mostOnBox, type WiringRules } from './wiring-lengths';
import { type BoxPlaceRead, type NoPlace, SUNNY_HOURS } from './wiring-place-read';
import type { WiringWorked } from './wiring-protect';
import { type BoxLoad, type StringRead, stringVoltsOf, type WiringRead } from './wiring-reads';
import { supplyRefuses } from './wiring-supply';
import { onBoxesOf } from './wiring-things';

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
  /** Strings with no way to their inverter. */
  readonly lost: readonly StringRead['string']['id'][];
  readonly supply: WiringSupply;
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
      ...(lost.includes(string.id) ? [{ kind: 'no_way' as const, string: nth }] : []),
    ];
  });
}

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
    ...place.warns.map((warn) => ({ kind: warn, box: nth })),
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
    return [{ kind: percent > to ? 'full' : 'big', box: nth, percent }];
  };
  return [
    ...(refused === null ? [] : [joins[refused]]),
    ...carries(),
    ...(guessed === undefined
      ? []
      : [{ kind: 'guessed' as const, box: nth, amps: guessed.input.shortCircuitA }]),
  ];
}

function cableFaults({ worked }: FaultsAsk): readonly WiringFault[] {
  if (worked === null) return [];
  const strings = worked.strings.flatMap(({ string, nth, state, lossPercent }): WiringFault[] => {
    const cable = cableNameOf({ of: 'string', string });
    if (state === 'good') return [];
    return state === 'cannot'
      ? [{ kind: 'thin_cable', cable, string: nth }]
      : [{ kind: 'loses', cable, string: nth, lossPercent }];
  });
  const grid = worked.grid.flatMap(({ cable, state, breakerA, lossPercent }): WiringFault[] => {
    // Past the largest breaker an engineer groups the inverters by transformer: no cable is at fault.
    if (state === 'good' || breakerA === null) return [];
    return state === 'cannot'
      ? [{ kind: 'thin_cable', cable, string: null }]
      : [{ kind: 'loses', cable, string: null, lossPercent }];
  });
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

/** What is wrong with the site as a whole. */
function siteFaults({ read, wiring, supply, rules, document }: FaultsAsk): readonly WiringFault[] {
  const { free } = read;
  const { supply: rule, shutOff, powerCompany } = rules.facts;
  const { loadKw, phases } = supply;
  const kw = countedKw(read, rules);
  const last = powerCompany.lastPanelMayPass ? lastPanelKw(document) : 0;
  const gap = phaseGapKw(read);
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
    ...read.boxes.flatMap((load) => [...placeFaults(ask, load), ...loadFaults(ask, load)]),
    ...cableFaults(ask),
    ...siteFaults(ask),
  ];
  const place = (fault: WiringFault) =>
    (faultTone(fault) === 'red' ? 0 : FAULT_KINDS.length) + FAULT_KINDS.indexOf(fault.kind);
  return all.sort((a, b) => place(a) - place(b));
}

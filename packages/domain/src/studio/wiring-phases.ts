import {
  endsOnBox,
  type InverterFacts,
  type StudioWiring,
  WIRING_PHASES,
  type WiringPhase,
} from './wiring';
import { batteryAt } from './wiring-battery';
import type { SourceId } from './wiring-ids';
import { isSmall, unitsOf } from './wiring-lines';

/**
 * How the things of 1 phase share a 3-phase meter (`T-M05-006`): the inverters, the lines of small ones and a
 * battery on the grid's side. Each new one goes on the phase that carries the least.
 */

/**
 * A wiring on a meter of 1 phase: all of it gives into the one wire, whatever phase each thing was put on for
 * another meter.
 */
export function onOneWire(wiring: StudioWiring): StudioWiring {
  const off = <Item extends { readonly phase?: WiringPhase }>(item: Item): Item => {
    const { phase: _none, ...rest } = item;
    return rest as Item;
  };
  const { boxes, strings, batteries } = wiring;
  return {
    ...wiring,
    boxes: boxes.map(off),
    strings: strings.map((string) =>
      endsOnBox(string.to) ? string : { ...string, to: off(string.to) },
    ),
    ...(batteries === undefined ? {} : { batteries: batteries.map(off) }),
  };
}

/** The kW on each phase. */
export type OnPhases = ReadonlyMap<WiringPhase, number>;

/** Something that gives its power to the grid's side, and the phase it is on. */
export interface Feed {
  readonly id: SourceId;
  readonly acKw: number;
  readonly phase: WiringPhase | undefined;
}

const W_PER_KW = 1000;

/** The kW of a line of so many small inverters. */
export const lineKw = (spec: InverterFacts & { kind: 'micro_inverter' }, units: number): number =>
  ((spec.ratedAcW ?? 0) * units) / W_PER_KW;

/** The inverters and the lines: what sends the sun's power out. */
export function sunFeedsOf({
  boxes,
  models,
  strings,
}: Pick<StudioWiring, 'boxes' | 'models' | 'strings'>): readonly Feed[] {
  const specs = new Map(models.map(({ id, spec }) => [id, spec]));
  return [
    ...boxes.flatMap(({ id, model, phase }): Feed[] => {
      const spec = specs.get(model);
      return spec?.kind === 'inverter' ? [{ id, acKw: spec.acKw ?? 0, phase }] : [];
    }),
    ...strings.flatMap(({ id, to, runs }): Feed[] => {
      if (endsOnBox(to)) return [];
      const spec = specs.get(to.line);
      if (spec === undefined || !isSmall(spec)) return [];
      return [{ id, acKw: lineKw(spec, unitsOf(spec, runs)), phase: to.phase }];
    }),
  ];
}

/** The kW that the sun gives the grid's side: every inverter and every line of small ones. */
export const acKwOf = (wiring: Pick<StudioWiring, 'boxes' | 'models' | 'strings'>): number =>
  sunFeedsOf(wiring).reduce((sum, { acKw }) => sum + acKw, 0);

/** The battery on the grid's side, as something that feeds it. */
function batteryFeedOf(wiring: StudioWiring): readonly Feed[] {
  const battery = batteryAt(wiring, 'ac');
  if (battery === null) return [];
  const { spec, count, phase } = battery;
  return [{ id: 'ac', acKw: (spec.powerKw ?? 0) * count, phase }];
}

/** What some things put on each phase; one of 3 phases is the same on all of them. */
function onPhases(feeds: readonly Feed[]): OnPhases {
  const on = new Map<WiringPhase, number>(WIRING_PHASES.map((phase) => [phase, 0]));
  for (const { phase, acKw } of feeds) {
    if (phase !== undefined) on.set(phase, (on.get(phase) ?? 0) + acKw);
  }
  return on;
}

/** No phase carries anything yet. */
export const NOTHING_ON: OnPhases = onPhases([]);

/** What the inverters and the lines of a wiring put on each phase. */
export const sunOn = (wiring: Pick<StudioWiring, 'boxes' | 'models' | 'strings'>): OnPhases =>
  onPhases(sunFeedsOf(wiring));

/** What stands on each phase of a wiring, its battery with it. */
export const phasesOn = (wiring: StudioWiring): OnPhases =>
  onPhases([...sunFeedsOf(wiring), ...batteryFeedOf(wiring)]);

/** The phase that carries the least, the first of equals. */
export const leastPhase = (on: OnPhases): WiringPhase =>
  [...WIRING_PHASES].sort((a, b) => (on.get(a) ?? 0) - (on.get(b) ?? 0))[0] ?? WIRING_PHASES[0];

/** The phase of each load of 1 phase, the heaviest first; none for one of 3 phases (`null`). */
export function phasesShared(
  loads: readonly (number | null)[],
  stands: OnPhases = NOTHING_ON,
): readonly (WiringPhase | undefined)[] {
  const on = new Map(stands);
  const out = loads.map((): WiringPhase | undefined => undefined);
  const heaviest = loads
    .flatMap((kw, i) => (kw === null ? [] : [{ kw, i }]))
    .sort((a, b) => b.kw - a.kw);
  for (const { kw, i } of heaviest) {
    const phase = leastPhase(on);
    on.set(phase, (on.get(phase) ?? 0) + kw);
    out[i] = phase;
  }
  return out;
}

const gapOf = (on: OnPhases): number => Math.max(...on.values()) - Math.min(...on.values());

/** How far the phases would differ, in kW, once some loads of 1 phase are shared over them. */
export function gapOnceShared(loads: readonly number[], stands: OnPhases): number {
  const on = new Map(stands);
  for (const [i, phase] of phasesShared(loads, stands).entries()) {
    if (phase !== undefined) on.set(phase, (on.get(phase) ?? 0) + (loads[i] ?? 0));
  }
  return gapOf(on);
}

/**
 * How far the phases differ, in kW, by what sends the sun's power out. A battery on the grid's side gives its
 * power to the house, so it is not counted here.
 */
export const phaseGapKw = (wiring: StudioWiring): number => gapOf(sunOn(wiring));

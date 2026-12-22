import type { SurgeType } from './device-sheets';
import type { StudioDocument } from './document';
import type { StudioWiring, WiringAir } from './wiring';
import type { CablePick } from './wiring-cable-size';
import { type BoxId, type CableName, cableNameOf } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import type { WiringWorked } from './wiring-protect';
import { inputAmpsOf, stringVoltsOf, type WiringRead } from './wiring-reads';

/**
 * *Checks* (`T-M05-006`, `E24`): each number of the wiring an engineer looks at, as values, each with
 * where it is from. One line a kind: the string, the input or the cable that is nearest its limit speaks
 * for the others. What is wrong stands above them (`wiringFaultsOf`).
 */

export type WiringCheck =
  | { readonly kind: 'cold'; readonly air: WiringAir }
  /** The string nearest its limit, on the coldest dawn and the hottest day; what the inverter takes. */
  | {
      readonly kind: 'volts';
      readonly string: number;
      readonly coldV: number;
      readonly hotV: number;
      readonly fromV: number;
      readonly toV: number;
    }
  | {
      readonly kind: 'input';
      readonly box: number;
      readonly input: number;
      readonly workA: number;
      readonly maxA: number;
      readonly shortA: number;
      readonly mostShortA: number;
    }
  /** `fuseA` null: none is needed with so many strings on an input. */
  | { readonly kind: 'fuse'; readonly fuseA: number | null; readonly strings: number }
  | {
      readonly kind: 'dc_cable';
      /** The one that loses the most. */
      readonly cable: CableName;
      readonly mm2: readonly number[];
      readonly lossPercent: number;
      readonly mostPercent: number;
    }
  | {
      readonly kind: 'surge_dc' | 'surge_ac';
      readonly bothEnds: boolean;
      readonly pastM: number;
      /** A lightning rod stands on the roof: the part takes a part of a strike too. */
      readonly type: SurgeType;
    }
  /** `beside`: how many inverters have none of their own; `inside`: how many need one where the cable enters. */
  | { readonly kind: 'dc_switch'; readonly beside: number; readonly inside: number }
  | {
      readonly kind: 'breaker';
      /** `box`: each inverter's own; `main`: the one before the meter. */
      readonly at: 'box' | 'main';
      /** `null`: more than any breaker there is. */
      readonly breakerA: number | null;
      readonly amps: number;
      readonly times: number;
      readonly count: number;
      readonly phases: 1 | 3;
    }
  | {
      readonly kind: 'ac_cable';
      readonly at: 'box' | 'main';
      readonly cable: CableName;
      readonly pick: CablePick;
      readonly breakerA: number | null;
      readonly lossPercent: number;
    }
  | { readonly kind: 'ac_switch'; readonly count: number; readonly pastM: number }
  | { readonly kind: 'leak'; readonly mA: number }
  /** What may go out to the street: all of it, up to so many kW, or nothing. */
  | { readonly kind: 'export'; readonly kw: number | null; readonly brands: number }
  | { readonly kind: 'solar_meter' | 'lock_switch' }
  | { readonly kind: 'relay'; readonly aboveKva: number }
  | {
      readonly kind: 'earth';
      readonly pits: number;
      readonly mostOhm: number;
      readonly mm2: number;
      readonly boxMm2: number;
      readonly rod: boolean;
    }
  /** How strong each breaker must be is the power company's to say. */
  | { readonly kind: 'breaker_strength' }
  /** The bars of the main electrical panel carry the street and the sun together. */
  | { readonly kind: 'panel_bars' }
  | { readonly kind: 'diesel'; readonly has: boolean | null }
  /** Cable inside a room that nobody typed is not counted. */
  | { readonly kind: 'inside_metres'; readonly count: number; readonly box: BoxId }
  /** Salt in the air near the sea. */
  | { readonly kind: 'salt'; readonly km: number };

export interface ChecksAsk {
  readonly document: StudioDocument;
  readonly wiring: StudioWiring;
  readonly read: WiringRead;
  readonly worked: WiringWorked | null;
  /** How far the sea is, where it is near enough to eat metal; `null`: it is not, or not known. */
  readonly saltKm: number | null;
  readonly rules: WiringRules;
}

/** The volts of the string that stands nearest the inverter's limit. */
function voltsCheck({ read }: ChecksAsk): WiringCheck | null {
  const [top] = read.strings
    .flatMap((each) => {
      const volts = stringVoltsOf(each);
      const spec = each.box === null ? null : (read.boxes[each.box - 1]?.spec ?? null);
      if (volts === null || spec?.mppt == null || spec.maxDcV == null) return [];
      const toV = Math.min(spec.maxDcV, each.span?.stopV ?? spec.maxDcV);
      return [{ nth: each.nth, volts, fromV: spec.mppt.minV, toV }];
    })
    .sort((a, b) => b.volts.coldV / b.toV - a.volts.coldV / a.toV);
  if (top === undefined) return null;
  const { nth, volts, fromV, toV } = top;
  return { kind: 'volts', string: nth, ...volts, fromV, toV };
}

/** The input that carries the most of what it may. */
function inputCheck({ document, read, rules }: ChecksAsk): WiringCheck | null {
  const [top] = read.boxes
    .flatMap(({ nth, inputs }) =>
      inputs.flatMap(({ input, strings }, at) => {
        if (strings.length === 0) return [];
        const { workA, shortA } = inputAmpsOf(document, read, strings, rules);
        const mostShortA = input.shortCircuitA;
        return [{ box: nth, input: at, workA, maxA: input.maxA, shortA, mostShortA }];
      }),
    )
    .sort((a, b) => b.shortA / b.mostShortA - a.shortA / a.mostShortA);
  return top === undefined ? null : { kind: 'input', ...top };
}

/** The lines of the panels' side, once the cables are known. */
function dcChecks({ read, rules }: ChecksAsk, worked: WiringWorked) {
  const { strings, boxes, rod } = worked;
  const { loss, surge } = rules.facts;
  const type: SurgeType = rod ? 'type_1_2' : 'type_2';
  const most = Math.max(0, ...read.strings.map(({ twins }) => twins.length));
  const fuses = strings.flatMap(({ fuseA }) => fuseA ?? []);
  const [worst] = [...strings].sort((a, b) => b.lossPercent - a.lossPercent);
  if (worst === undefined) return [];
  const lines: WiringCheck[] = [
    { kind: 'fuse', fuseA: fuses.length === 0 ? null : Math.max(...fuses), strings: most },
    {
      kind: 'dc_cable',
      mm2: [...new Set(strings.map(({ pick }) => pick.mm2))].sort((a, b) => a - b),
      cable: cableNameOf({ of: 'string', string: worst.string }),
      lossPercent: worst.lossPercent,
      mostPercent: loss.dcPercent,
    },
    {
      ...{ kind: 'surge_dc', type, pastM: surge.bothEndsPastM },
      bothEnds: boxes.some(({ surgeDcBoth }) => surgeDcBoth),
    },
    {
      kind: 'dc_switch',
      beside: boxes.filter(({ dcSwitch }) => dcSwitch).length,
      inside: boxes.filter(({ insideSwitch }) => insideSwitch).length,
    },
  ];
  return lines;
}

/** The lines of the grid's side, once the cables are known. */
function acChecks({ read, rules }: ChecksAsk, worked: WiringWorked): readonly WiringCheck[] {
  const { grid, boxes, rod, amps } = worked;
  const { breaker, surge, leakSwitch, powerCompany } = rules.facts;
  const [own] = grid
    .filter(({ goes }) => goes === 'to_board')
    .sort((a, b) => b.amps - a.amps || b.lossPercent - a.lossPercent);
  const main = grid.find(({ goes }) => goes === 'to_meter');
  const three = read.boxes.some(({ spec, box }) => spec?.phases === 3 || box.phase !== undefined);
  const phases = three ? 3 : 1;
  const lines: WiringCheck[] = [];
  const add = (at: 'box' | 'main', part: typeof own, count: number) => {
    if (part === undefined) return;
    const { cable, breakerA, pick, lossPercent } = part;
    const its = { at, breakerA };
    const flows = at === 'main' ? amps : part.amps;
    lines.push({ kind: 'breaker', ...its, amps: flows, times: breaker.times, count, phases });
    lines.push({ kind: 'ac_cable', ...its, cable, pick, lossPercent });
  };
  add('box', own, read.boxes.length);
  if (read.boxes.length > 1) add('main', main, 1);
  const far = boxes.filter(({ acSwitch }) => acSwitch).length;
  if (far > 0) lines.push({ kind: 'ac_switch', count: far, pastM: breaker.switchPastM });
  if (leakSwitch !== null) lines.push({ kind: 'leak', mA: leakSwitch.mA });
  lines.push({
    ...{ kind: 'surge_ac', type: rod ? 'type_1_2' : 'type_2', pastM: surge.bothEndsPastM },
    bothEnds: boxes.some(({ surgeAcBoth }) => surgeAcBoth),
  });
  if (powerCompany.solarMeter) lines.push({ kind: 'solar_meter' });
  if (powerCompany.lockSwitch) lines.push({ kind: 'lock_switch' });
  const { relayAboveKva } = powerCompany;
  if (relayAboveKva !== null && read.acKw > relayAboveKva) {
    lines.push({ kind: 'relay', aboveKva: relayAboveKva });
  }
  return lines;
}

/** Every line of the list, in the order the power goes: from the panels to the street, and the earth last. */
export function wiringChecksOf(ask: ChecksAsk): readonly WiringCheck[] {
  const { wiring, read, worked, saltKm, rules } = ask;
  const { earth } = rules.facts;
  const untold = wiring.boxes.filter(
    ({ place }) => place.on === 'inside' && place.insideM === undefined,
  );
  const [first] = untold;
  const lines: readonly (WiringCheck | null)[] = [
    { kind: 'cold', air: wiring.air },
    voltsCheck(ask),
    inputCheck(ask),
    ...(worked === null ? [] : [...dcChecks(ask, worked), ...acChecks(ask, worked)]),
    {
      ...{ kind: 'export', kw: wiring.exportKw ?? null },
      brands: new Set(wiring.models.map(({ brand }) => brand)).size,
    },
    { kind: 'breaker_strength' },
    wiring.joins === undefined ? null : { kind: 'panel_bars' },
    { kind: 'diesel', has: wiring.diesel ?? null },
    first === undefined ? null : { kind: 'inside_metres', count: untold.length, box: first.id },
    saltKm === null ? null : { kind: 'salt', km: saltKm },
    worked === null
      ? null
      : {
          ...{ kind: 'earth', pits: earth.pits, mostOhm: earth.mostOhm },
          ...{ mm2: worked.earthMm2, rod: worked.rod },
          boxMm2: Math.max(0, ...worked.boxes.map(({ earthMm2 }) => earthMm2)),
        },
  ];
  return lines.flatMap((line) =>
    line === null || (read.boxes.length === 0 && line.kind !== 'cold') ? [] : [line],
  );
}

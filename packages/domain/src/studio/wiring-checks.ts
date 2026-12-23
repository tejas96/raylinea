import type { WiringCables } from './cables';
import type { SurgeType } from './device-sheets';
import type { StudioDocument } from './document';
import type { StudioWiring } from './wiring';
import type { WiringCheck } from './wiring-check-kinds';
import type { WiringSupply } from './wiring-faults';
import { cableNameOf } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { fuseFrom, type WiringWorked } from './wiring-protect';
import { inputAmpsOf, stringVoltsOf, type WiringRead } from './wiring-reads';
import { cablesOverWalks } from './wiring-walks';

/**
 * *Checks* (`T-M05-006`, `E24`): each number of the wiring an engineer looks at, as values, each with
 * where it is from. One line a kind: the string, the input or the cable that is nearest its limit speaks
 * for the others. What is wrong stands above them (`wiringFaultsOf`).
 */

export interface ChecksAsk {
  readonly document: StudioDocument;
  readonly wiring: StudioWiring;
  readonly read: WiringRead;
  readonly worked: WiringWorked | null;
  /** How far the sea is, where it is near enough to eat metal; `null`: it is not, or not known. */
  readonly saltKm: number | null;
  readonly supply: WiringSupply;
  readonly cables: WiringCables | null;
  readonly rules: WiringRules;
}

/** What the datasheets of the panels in use leave out, each with the number taken for it. */
function panelGuesses({ document, rules }: ChecksAsk): readonly WiringCheck[] {
  const used = new Set((document.panels?.rows ?? []).map(({ kind }) => kind));
  const specs = (document.panels?.kinds ?? []).filter(({ id }) => used.has(id));
  const { tempCoeffPmaxPct, panelMaxSystemV } = rules.facts.strings;
  const out: WiringCheck[] = [];
  if (specs.some(({ spec }) => spec.tempCoeffPmaxPct === null)) {
    out.push({ kind: 'panel_guess', of: 'heat', value: tempCoeffPmaxPct });
  }
  if (specs.some(({ spec }) => spec.maxSystemV == null)) {
    out.push({ kind: 'panel_guess', of: 'system_volts', value: panelMaxSystemV });
  }
  return out;
}

/** What the place of the inverters and the cables' ways ask for. */
function placeChecks({ document, wiring, cables }: ChecksAsk): readonly WiringCheck[] {
  const count = cables === null ? 0 : cablesOverWalks(document, cables);
  const ground = wiring.boxes.some(({ place }) => place.on === 'ground');
  return [
    ...(count > 0 ? [{ kind: 'bridge', count } as const] : []),
    ...(ground ? [{ kind: 'ground' } as const] : []),
  ];
}

/** The site's supply: its phases, and that nobody told the load. */
const supplyChecks = ({ supply, wiring }: ChecksAsk): readonly WiringCheck[] =>
  wiring.grid === 'none'
    ? []
    : [
        { kind: 'phases', phases: supply.phases },
        ...(supply.loadKw === null ? [{ kind: 'no_load' } as const] : []),
      ];

/** The volts of the string that stands nearest the inverter's limit. */
function voltsCheck({ read }: ChecksAsk): WiringCheck | null {
  const [top] = read.strings
    .flatMap((each) => {
      const volts = stringVoltsOf(each);
      const spec = each.box === null ? null : (read.boxes[each.box - 1]?.spec ?? null);
      if (volts === null || spec?.mppt == null || spec.maxDcV == null) return [];
      const toV = Math.min(spec.maxDcV, each.span?.stopV ?? spec.maxDcV);
      return [
        { nth: each.nth, volts, fromV: spec.mppt.minV, toV, worksV: each.span?.worksV ?? toV },
      ];
    })
    .sort((a, b) => b.volts.coldV / b.toV - a.volts.coldV / a.toV);
  if (top === undefined) return null;
  const { nth, volts, fromV, toV, worksV } = top;
  const waits = volts.coldV > worksV && volts.coldV <= toV;
  return { kind: 'volts', string: nth, ...volts, fromV, toV: waits ? worksV : toV, waits };
}

/** The input that carries the most of what it may. */
function inputCheck({ document, read, rules }: ChecksAsk): WiringCheck | null {
  const [top] = read.boxes
    .flatMap(({ nth, inputs }) =>
      inputs.flatMap(({ input, strings }, at) => {
        if (strings.length === 0) return [];
        const { workA, shortA } = inputAmpsOf(document, read, strings, rules);
        const { maxA, shortCircuitA: mostShortA, guessed } = input;
        return [{ box: nth, input: at, workA, maxA, shortA, mostShortA, guessed }];
      }),
    )
    .sort((a, b) => b.shortA / b.mostShortA - a.shortA / a.mostShortA);
  return top === undefined ? null : { kind: 'input', ...top };
}

/** The fuse of the string that comes nearest to one, or the largest where some need it. */
function fuseCheck({ document, read, rules }: ChecksAsk, { strings }: WiringWorked): WiringCheck {
  const kinds = new Map((document.panels?.kinds ?? []).map(({ id, spec }) => [id, spec]));
  const rows = new Map((document.panels?.rows ?? []).map(({ id, kind }) => [id, kinds.get(kind)]));
  const fuses = new Map(strings.map(({ string, fuseA }) => [string, fuseA]));
  const [top] = read.strings
    .map(({ string, panels: [first], twins }) => {
      const spec = first === undefined ? undefined : rows.get(first.row);
      const from = spec === undefined ? null : fuseFrom(spec, rules);
      return { strings: twins.length, from, fuseA: fuses.get(string.id) ?? null };
    })
    .sort(
      (a, b) =>
        (b.fuseA ?? 0) - (a.fuseA ?? 0) ||
        b.strings / (b.from ?? Number.POSITIVE_INFINITY) -
          a.strings / (a.from ?? Number.POSITIVE_INFINITY),
    );
  return { kind: 'fuse', ...(top ?? { strings: 0, from: null, fuseA: null }) };
}

/** The lines of the panels' side, once the cables are known. */
function dcChecks(ask: ChecksAsk, worked: WiringWorked) {
  const { rules } = ask;
  const { strings, boxes, rod } = worked;
  const { loss, surge } = rules.facts;
  const type: SurgeType = rod ? 'type_1_2' : 'type_2';
  const [worst] = [...strings].sort((a, b) => b.lossPercent - a.lossPercent);
  if (worst === undefined) return [];
  const lines: WiringCheck[] = [
    fuseCheck(ask, worked),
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
    { kind: 'dc_switch', beside: boxes.filter(({ dcSwitch }) => dcSwitch).length },
    ...(boxes.some(({ insideSwitch }) => insideSwitch) ? [{ kind: 'dc_inside' } as const] : []),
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
  const lines: WiringCheck[] = [];
  const add = (at: 'box' | 'main', part: typeof own, count: number) => {
    if (part === undefined) return;
    const { cable, breakerA, pick, lossPercent, boxes: on } = part;
    // One that gives 1 phase needs 2 poles, also on a 3-phase meter; several share its three phases.
    const three = read.boxes.some(
      ({ spec, box }) =>
        on.includes(box.id) && (spec?.phases === 3 || (on.length > 1 && box.phase !== undefined)),
    );
    const phases = three ? 3 : 1;
    const its = { at, breakerA };
    const flows = at === 'main' ? amps : part.amps;
    lines.push({ kind: 'breaker', ...its, amps: flows, times: breaker.times, count, phases });
    lines.push({ kind: 'ac_cable', ...its, cable, pick, lossPercent });
  };
  add('box', own, read.boxes.length);
  if (read.boxes.length > 1) add('main', main, 1);
  const hot = grid.find(({ hotKind }) => hotKind);
  if (hot !== undefined) lines.push({ kind: 'hot_cable', cable: hot.cable });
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
    ...panelGuesses(ask),
    rules.facts.dcLimitV.building === null ? { kind: 'no_rule' } : null,
    inputCheck(ask),
    ...(worked === null ? [] : [...dcChecks(ask, worked), ...acChecks(ask, worked)]),
    {
      ...{ kind: 'export', kw: wiring.exportKw ?? null },
      brands: new Set(wiring.models.map(({ brand }) => brand)).size,
    },
    ...supplyChecks(ask),
    { kind: 'breaker_strength' },
    wiring.grid === 'none' ? null : { kind: 'joins', own: wiring.joins !== undefined },
    wiring.joins === undefined ? null : { kind: 'panel_bars' },
    { kind: 'diesel', has: wiring.diesel ?? null },
    first === undefined ? null : { kind: 'inside_metres', count: untold.length, box: first.id },
    ...placeChecks(ask),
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

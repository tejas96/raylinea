import type { StudioWiring } from './wiring';
import { dawnPassed } from './wiring-air';
import { batteryHoldsKwh } from './wiring-battery';
import { aloneOf } from './wiring-battery-faults';
import type { ChecksAsk, WiringCheck } from './wiring-check-kinds';
import { feedChecks, sizesOf } from './wiring-checks-feeds';
import { acSurgeCheck, dcGuardChecks, leakChecks } from './wiring-checks-guards';
import { companyCasesOf } from './wiring-guards';
import { cableNameOf } from './wiring-ids';
import { feedsNothing, smallFirst, unitsUnder } from './wiring-lines';
import { fuseFrom, type WiringWorked } from './wiring-protect';
import type { BatteryWork } from './wiring-protect-battery';
import { inputAmpsOf } from './wiring-reads';
import { panelsOfRuns } from './wiring-runs';
import { stringVoltsOf } from './wiring-string-reads';
import { cablesOverWalks } from './wiring-walks';

/**
 * *Checks*: each number of the wiring an engineer looks at, as values, each with
 * where it is from. One line a kind: the string, the input or the cable that is nearest its limit speaks
 * for the others. What is wrong stands above them (`wiringFaultsOf`).
 */

type ChecksMade = NonNullable<ChecksAsk['made']>;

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
function placeChecks({ document, wiring, made }: ChecksAsk): readonly WiringCheck[] {
  const count = made === null ? 0 : cablesOverWalks(document, made.cables);
  const ground = wiring.boxes.some(({ place }) => place.on === 'ground');
  return [
    ...(count > 0 ? [{ kind: 'bridge', count } as const] : []),
    ...(ground ? [{ kind: 'ground' } as const] : []),
  ];
}

/** The site's supply: its phases, and that nobody told the load; or that no line comes there. */
const supplyChecks = ({ supply, wiring }: ChecksAsk): readonly WiringCheck[] =>
  wiring.grid === 'none'
    ? [{ kind: 'no_meter' }]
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

/** The input over its short-circuit limit, else the one furthest over its working current, else the nearest to a limit. */
function inputCheck({ document, read, rules }: ChecksAsk): WiringCheck | null {
  const all = read.boxes
    .flatMap(({ nth, inputs }) =>
      inputs.flatMap(({ input, strings }, at) => {
        if (strings.length === 0) return [];
        const { workA, shortA } = inputAmpsOf(document, read, strings, rules);
        const { maxA, shortCircuitA: mostShortA, guessed } = input;
        return [{ box: nth, input: at, workA, maxA, shortA, mostShortA, guessed }];
      }),
    )
    .sort((a, b) => b.shortA / b.mostShortA - a.shortA / a.mostShortA);
  const [near] = all;
  if (near === undefined) return null;
  // What may break it comes before what it only cuts.
  if (near.shortA > near.mostShortA) return { kind: 'input', ...near, over: 'short' };
  const most = all.reduce((a, b) => (b.workA / b.maxA > a.workA / a.maxA ? b : a), near);
  return most.workA > most.maxA
    ? { kind: 'input', ...most, over: 'work' }
    : { kind: 'input', ...near, over: null };
}

/** The panel on a small inverter to look at first. */
function smallCheck({ read }: ChecksAsk): WiringCheck | null {
  const first = smallFirst(read.strings.flatMap(({ line }) => line?.top ?? []));
  return first && { kind: 'small', ...first };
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
function dcChecks(ask: ChecksAsk, made: ChecksMade) {
  const { rules } = ask;
  const { worked } = made;
  const { strings } = worked;
  const { loss } = rules.facts;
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
    ...dcGuardChecks(ask, made),
  ];
  return lines;
}

/** The lines of the grid's side, once the cables are known. */
function acChecks(ask: ChecksAsk, made: ChecksMade): readonly WiringCheck[] {
  const { read, wiring, rules } = ask;
  const { worked } = made;
  const { boxes } = worked;
  const { breaker, powerCompany } = rules.facts;
  const lines: WiringCheck[] = [...feedChecks(ask, worked)];
  const far = boxes.filter(({ acSwitch }) => acSwitch).length;
  if (far > 0) lines.push({ kind: 'ac_switch', count: far, pastM: breaker.switchPastM });
  lines.push(acSurgeCheck(ask, made));
  lines.push(...leakChecks(ask));
  // The rest is the power company's.
  if (wiring.grid === 'none') return lines;
  const cases = companyCasesOf(rules.facts, wiring);
  if (cases.includes('solar_meter')) lines.push({ kind: 'solar_meter' });
  if (cases.includes('lock_switch')) lines.push({ kind: 'lock_switch' });
  const { relayAboveKva } = powerCompany;
  if (relayAboveKva !== null && read.acKw > relayAboveKva) {
    lines.push({ kind: 'relay', aboveKva: relayAboveKva });
  }
  return lines;
}

/** The combiners of central inverters: the one with the most strings speaks for all. */
function combinerChecks(worked: WiringWorked | null): readonly WiringCheck[] {
  const [top] = [...(worked?.combiners ?? [])].sort((a, b) => b.amps - a.amps);
  if (worked === null || top === undefined) return [];
  const { strings, switchA } = top;
  const picks = sizesOf(worked.combiners);
  return [{ kind: 'combiners', count: worked.combiners.length, strings, switchA, picks }];
}

/** How long all batteries run the house with no sun; `null` where none does, or the datasheet of one that does is silent. */
function hoursAlone({ wiring: { batteries = [] }, read }: ChecksAsk): number | null {
  const runs = batteries.flatMap((each) => {
    const alone = aloneOf(each, read);
    return alone === null ? [] : [{ hours: alone.hours, kwh: batteryHoldsKwh(each) }];
  });
  if (runs.length === 0 || runs.some(({ kwh }) => kwh === null)) return null;
  return runs.reduce((sum, { hours }) => sum + hours, 0);
}

/** What the batteries ask for: a line for each fuse and size of cable. */
function batteryChecks(
  { wiring: { batteries = [] }, rules }: ChecksAsk,
  worked: WiringWorked | null,
): readonly WiringCheck[] {
  if (batteries.length === 0) return [];
  const lines: WiringCheck[] = [];
  const works = [...(worked?.batteries ?? [])].sort((a, b) => b.lossPercent - a.lossPercent);
  const kindOf = ({ fuseA, pick }: BatteryWork) => `${fuseA}:${pick.sideBySide}:${pick.mm2}`;
  for (const [i, work] of works.entries()) {
    // Of batteries with one fuse and one size, the one whose cable loses the most speaks for all.
    if (works.findIndex((each) => kindOf(each) === kindOf(work)) !== i) continue;
    const { box, amps, guessed, fuseA, pick, lossPercent, askPort } = work;
    const cable = cableNameOf({ of: 'battery', joins: box });
    lines.push({
      ...{ kind: 'battery_cable', cable, amps, guessed, fuseA, pick, lossPercent, askPort },
      mostPercent: rules.facts.loss.batteryPercent,
    });
  }
  lines.push({
    kind: 'battery_place',
    air: batteries.some(({ spec }) => spec.chemistry === 'lead_acid'),
  });
  const onBoxes = batteries.filter(({ joins }) => joins !== 'ac').length;
  if (onBoxes > 1) lines.push({ kind: 'battery_apart', count: onBoxes });
  return lines;
}

/** The small parts under the panels, by their name and how many units: what the engineer orders. */
function partsCheck({ optimisers }: StudioWiring): WiringCheck | null {
  if (optimisers === undefined) return null;
  const { brand, model, spec, under } = optimisers;
  const shutsOff = (spec.does ?? 'optimise') !== 'optimise';
  return {
    kind: 'parts',
    count: unitsUnder(spec, panelsOfRuns(under)),
    name: `${brand} ${model}`,
    shutsOff,
  };
}

/** Every line of the list, in the order the power goes: from the panels to the street, then the earth and the LA. */
export function wiringChecksOf(ask: ChecksAsk): readonly WiringCheck[] {
  const { wiring, made, saltKm, overRod, rules } = ask;
  const worked = made?.worked ?? null;
  const offGrid = wiring.grid === 'none';
  const { earth } = rules.facts;
  const untold = wiring.boxes.filter(
    ({ place }) => place.on === 'inside' && place.insideM === undefined,
  );
  const [first] = untold;
  const nothing = feedsNothing(ask);
  const lines: readonly (WiringCheck | null)[] = [
    {
      ...{ kind: 'cold', air: wiring.air },
      // Only a dawn a person typed is compared: one a station gave may differ from the station's of today.
      ours: wiring.air.from === 'typed' ? dawnPassed(wiring.air.coldC, ask.airOurs) : null,
    },
    voltsCheck(ask),
    ...panelGuesses(ask),
    rules.facts.dcLimitV.building === null ? { kind: 'no_rule' } : null,
    inputCheck(ask),
    smallCheck(ask),
    partsCheck(wiring),
    ...(made === null ? [] : [...dcChecks(ask, made), ...acChecks(ask, made)]),
    ...combinerChecks(worked),
    ...batteryChecks(ask, worked),
    offGrid
      ? { kind: 'cloudy', hours: hoursAlone(ask) }
      : {
          ...{ kind: 'export', kw: wiring.exportKw ?? null },
          brands: new Set(wiring.models.map(({ brand }) => brand)).size,
        },
    ...supplyChecks(ask),
    offGrid ? null : { kind: 'breaker_strength' },
    offGrid ? null : { kind: 'joins', own: wiring.joins !== undefined },
    wiring.joins === undefined ? null : { kind: 'panel_bars' },
    { kind: 'diesel', has: wiring.diesel ?? null },
    first === undefined ? null : { kind: 'inside_metres', count: untold.length, box: first.id },
    ...placeChecks(ask),
    saltKm === null ? null : { kind: 'salt', km: saltKm },
    worked === null
      ? null
      : {
          ...{ kind: 'earth', pits: worked.earth.pits, mostOhm: earth.mostOhm },
          ...{ mm2: worked.earthMm2, rod: worked.rod },
          boxMm2: Math.max(
            0,
            ...worked.boxes.map(({ earthMm2 }) => earthMm2),
            ...worked.grid
              .filter(({ goes }) => goes === 'to_board')
              .map(({ pick }) => Math.min(pick.mm2, earth.boxWireMostMm2)),
          ),
        },
    overRod === null ? null : { kind: 'la_low', ...overRod },
  ];
  return lines.flatMap((line) =>
    line === null || (nothing && line.kind !== 'cold') ? [] : [line],
  );
}

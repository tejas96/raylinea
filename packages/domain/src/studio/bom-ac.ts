import type { BomBreaker, BomSpec } from './bom';
import { ENDS_A_CABLE, type WiredAsk } from './bom-dc';
import {
  type Counted,
  CUT_SPARE,
  mm2Named,
  type Piped,
  partNamed,
  pipesOf,
  smallPart,
  smallSized,
} from './bom-lines';
import type { CompanyCase } from './cables';
import { breakerKindOf } from './wiring-cable-size';
import { phasesOn, polesOf } from './wiring-checks-feeds';
import { acSurgeWaysOf, companyCasesOf, leakGuardOf, surgeInside } from './wiring-guards';
import type { SourceId } from './wiring-ids';
import { linesOf } from './wiring-lines';
import { surgeAskedOf } from './wiring-protect';
import { type GridPart, SPARE_TIMES } from './wiring-protect-grid';
import { acSourcesOf } from './wiring-sources';

/**
 * The grid's side of a BOM: its cables in their pipes, the ACDBs with the breakers in them, and what the
 * power company asks for.
 */

/** The wires of a cable: three phases with their neutral, or one with it. */
export const CORES = { 1: 2, 3: 4 } as const;

/** A part of the way, with how many phases it carries. */
export interface Phased {
  readonly part: GridPart;
  readonly phases: 1 | 3;
}

export function phasedParts({ wiring, worked, facts }: WiredAsk): readonly Phased[] {
  const sources = acSourcesOf(wiring, facts.supply);
  return worked.grid.map((part) => ({
    part,
    phases: phasesOn(sources.filter(({ id }) => part.from.includes(id))),
  }));
}

/** What each case of the power company is bought as, and whether the solar's whole power goes through it. */
const COMPANY: Readonly<
  Record<CompanyCase, { readonly part: Parameters<typeof partNamed>[0]; readonly through: boolean }>
> = {
  solar_meter: { part: 'generation_meter', through: true },
  lock_switch: { part: 'lock_isolator', through: true },
  backup: { part: 'changeover', through: true },
  controller: { part: 'export_device', through: false },
};

/**
 * How many pieces a cable is laid in: one more for each thing that stands in its way, the isolator beside
 * an inverter or a case of the power company.
 */
function piecesOf({ wiring, worked, facts }: WiredAsk, { goes, from }: GridPart): number {
  if (goes === 'to_meter') {
    return 1 + companyCasesOf(facts, wiring).filter((kind) => COMPANY[kind].through).length;
  }
  const beside = worked.boxes.some(({ box, acSwitch }) => acSwitch && from.includes(box));
  return goes === 'to_board' && beside ? 2 : 1;
}

const cablesBought = (ask: WiredAsk, parts: readonly Phased[]): readonly Counted[] =>
  parts.flatMap(({ part, phases }): readonly Counted[] => {
    const { pick, metres, hotKind } = part;
    const { mm2, metal, sideBySide } = pick;
    const [cores, ends] = [CORES[phases], ENDS_A_CABLE * sideBySide * piecesOf(ask, part)];
    return [
      {
        ...{ group: 'ac', part: 'ac_cable' },
        name: { of: 'part', part: 'ac_cable', size: mm2Named(mm2), cores },
        spec: { kind: 'cable', metal, xlpe: hotKind },
        ...{ amount: (metres / SPARE_TIMES) * sideBySide, spare: CUT_SPARE, unit: 'm', rank: mm2 },
      },
      smallPart('ac', 'ac_gland', ends),
      smallSized('ac', 'ac_lug', mm2, ends * cores),
    ];
  });

/** What lies in a pipe: all of a cable, and of a line of small inverters only what is off the frames. */
function pipedAc({ wiring, cables, worked }: WiredAsk): readonly Piped[] {
  const offM = new Map<SourceId, number>(linesOf(wiring).map(({ string }) => [string.id, 0]));
  for (const { cables: ids, metres } of cables.stretches) {
    for (const id of ids) {
      const had = offM.get(id);
      if (had !== undefined) offM.set(id, had + metres);
    }
  }
  return worked.grid.map(({ from, pick, metres }) => {
    const [only] = from;
    const line = from.length === 1 && only !== undefined ? offM.get(only) : undefined;
    const mm2 = Array<number>(pick.sideBySide).fill(pick.mm2);
    return { mm2, metres: line ?? metres / SPARE_TIMES };
  });
}

type Acdb = Extract<BomSpec, { readonly kind: 'acdb' }>;

/** The breakers of a board, those of one size together, the largest first. */
function breakersOf(parts: readonly Phased[], { facts }: WiredAsk): readonly BomBreaker[] {
  const sizes = new Map<string, BomBreaker>();
  for (const { part, phases } of parts) {
    const { breakerA: amps } = part;
    if (amps === null) continue;
    const poles = polesOf(phases);
    const key = `${amps}|${poles}`;
    const count = (sizes.get(key)?.count ?? 0) + 1;
    sizes.set(key, { count, kind: breakerKindOf(facts.breaker, amps), amps, poles });
  }
  return [...sizes.values()].sort((a, b) => b.amps - a.amps);
}

/** The ACDBs that stand, and the main ones they end at. */
function boardsBought(ask: WiredAsk, parts: readonly Phased[]): readonly Counted[] {
  const { boards, mains } = ask.cables.stands;
  const surge = surgeAskedOf(ask.worked);
  const leaves = (cable: string) =>
    breakersOf(
      parts.filter(({ part }) => part.cable === cable),
      ask,
    );
  const board = (
    part: 'acdb' | 'main_acdb',
    from: readonly SourceId[],
    breakers: Acdb['breakers'],
    out: Acdb['out'],
  ): Counted => ({
    ...{ group: 'ac', part, name: partNamed(part), amount: 1 },
    spec: {
      ...{ kind: 'acdb', breakers, out, surge },
      leak: leakGuardOf(ask.wiring, ask.facts, from),
    },
  });
  const into = (goes: GridPart['goes'], from: readonly SourceId[]) =>
    parts.filter(({ part }) => part.goes === goes && part.from.every((id) => from.includes(id)));
  return [
    ...boards.map(({ cable, from }) => {
      const fed = into('to_board', from);
      const out = leaves(mains.length === 0 ? 'meter' : cable)[0] ?? null;
      // The breaker of one inverter alone is the board's own: its power leaves by no second one.
      return board('acdb', from, breakersOf(fed, ask), fed.length > 1 ? out : null);
    }),
    ...mains.map((_, nth) => {
      const from = boards.filter(({ main }) => main === nth).flatMap((each) => each.from);
      const fed = breakersOf(into('to_main', from), ask);
      return board('main_acdb', from, fed, leaves('meter')[0] ?? null);
    }),
  ];
}

/**
 * The SPDs at the ends of a long way that no ACDB stands at: each ACDB holds one. Past a long way to the
 * meter one stands there; and beside an inverter whose own is not enough, unless its ACDB is near and the meter far.
 */
function surgeBought({ read, worked, facts, wiring }: WiredAsk): readonly Counted[] {
  const past = ({ metres }: GridPart) => metres / SPARE_TIMES > facts.surge.bothEndsPastM;
  const { far } = acSurgeWaysOf(wiring, worked, facts);
  const surge = surgeAskedOf(worked);
  const farMeter =
    far.size > 0 &&
    wiring.grid !== 'none' &&
    worked.grid.some((part) => part.goes === 'to_meter' && past(part));
  const beside = read.boxes.filter(({ box, spec }) => {
    if (!far.has(box.id) || surgeInside(spec?.surgeAc, surge)) return false;
    const toBoard = worked.grid.find(
      (part) => part.goes === 'to_board' && part.from.includes(box.id),
    );
    return !farMeter || (toBoard !== undefined && past(toBoard));
  });
  const one = (at: 'inverter' | 'meter', amount: number, rank: number): Counted => ({
    ...{ group: 'ac', part: 'ac_spd', name: partNamed('ac_spd'), amount, rank },
    spec: { kind: 'surge', surge, at },
  });
  return [one('inverter', beside.length, 0), one('meter', farMeter ? 1 : 0, 1)];
}

/**
 * The isolators beside the inverters, the cases the power company asks for, and its own meter: also with no
 * meter on the picture yet, or no free place for a case beside it.
 */
function casesBought(
  { worked, wiring, facts }: WiredAsk,
  parts: readonly Phased[],
): readonly Counted[] {
  const last = parts.find(({ part }) => part.goes === 'to_meter');
  const switchOf = (phased: Phased | undefined): Counted['spec'] =>
    phased === undefined
      ? null
      : { kind: 'switch', amps: phased.part.breakerA, poles: polesOf(phased.phases) };
  const beside = worked.boxes.flatMap(({ box, acSwitch }): Counted[] => {
    const own = parts.find(({ part }) => part.goes === 'to_board' && part.from.includes(box));
    return acSwitch
      ? [
          {
            ...{ group: 'ac', part: 'ac_isolator', name: partNamed('ac_isolator'), amount: 1 },
            ...{ spec: switchOf(own), rank: own?.part.breakerA ?? 0 },
          },
        ]
      : [];
  });
  const asked = companyCasesOf(facts, wiring).map((kind): Counted => {
    const { part, through } = COMPANY[kind];
    const spec = through ? switchOf(last) : null;
    return { group: 'ac', part, name: partNamed(part), spec, amount: 1 };
  });
  return [
    ...beside,
    ...asked,
    {
      group: 'ac',
      part: 'net_meter',
      name: partNamed('net_meter'),
      amount: wiring.grid === 'none' ? 0 : 1,
    },
  ];
}

/** The grid's side of a wiring. */
export function acBought(ask: WiredAsk): readonly Counted[] {
  const parts = phasedParts(ask);
  return [
    ...cablesBought(ask, parts),
    ...pipesOf('ac', pipedAc(ask), ask.facts.conduit),
    ...boardsBought(ask, parts),
    ...surgeBought(ask),
    ...casesBought(ask, parts),
  ];
}

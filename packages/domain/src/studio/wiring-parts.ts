import type { WiringMarketFacts } from '../format/wiring-facts';
import type { BomBreaker } from './bom';
import type { CompanyCase, WiringCables } from './cables';
import type { LeakGuard, SurgeAsked } from './device-sheets';
import type { StudioWiring } from './wiring';
import { breakerKindOf } from './wiring-cable-size';
import { phasesOn, polesOf } from './wiring-checks-feeds';
import {
  acSurgeWaysOf,
  companyCasesOf,
  dcBoxesOf,
  leakGuardOf,
  type SwitchPart,
  surgeInside,
} from './wiring-guards';
import type { CableName, SourceId, StringId } from './wiring-ids';
import { type StringWork, surgeAskedOf, type WiringWorked } from './wiring-protect';
import { type GridPart, SPARE_TIMES } from './wiring-protect-grid';
import type { BoxLoad, WiringRead } from './wiring-reads';
import { acSourcesOf } from './wiring-sources';

/**
 * The DC boxes, isolators, SPDs, ACDBs, cases and meter of a wiring, and what is in each: the BOM counts them and
 * the electrical drawings draw them, so the two never say another thing. Combiners, batteries and what is under
 * the panels are read from `worked` and `wiring`.
 */

/** A wiring as the Wiring step worked it out. */
export interface WiredAsk {
  readonly wiring: StudioWiring;
  readonly read: WiringRead;
  readonly cables: WiringCables;
  readonly worked: WiringWorked;
  readonly facts: WiringMarketFacts;
}

/** The wires of a cable: three phases with their neutral, or one with it. */
export const CORES = { 1: 2, 3: 4 } as const;

/** A part of the way, with how many phases it carries. */
export interface Phased {
  readonly part: GridPart;
  readonly phases: 1 | 3;
}

/** What stands with an inverter. */
export interface BoxParts {
  readonly load: BoxLoad;
  /** Its DC box, with an isolator for each input in use; `null`: the inverter has inside what it is for. */
  readonly dcdb: {
    /** `null`: the inverter's datasheet names no input. */
    readonly isolators: number | null;
    /** `null`: no string of it needs one; `amps`: `null`: one of them needs more than any of the list. */
    readonly fuse: { readonly amps: number | null } | null;
  } | null;
  /** The isolators where the panels' cable enters the house. */
  readonly atDoor: number;
  /** An SPD beside it, on its AC side. */
  readonly acSurge: boolean;
  /** The isolator beside it, where its breaker is out of sight; its size `null`: no cable to an ACDB tells it. */
  readonly acSwitch: { readonly size: SwitchPart | null } | null;
}

/** What is in an ACDB. */
export interface BoardParts {
  /** The cable its power leaves by. */
  readonly cable: CableName;
  readonly from: readonly SourceId[];
  /** Those of one size together, the largest first. */
  readonly breakers: readonly BomBreaker[];
  /**
   * The breaker its power leaves by; `null` where the one of its only source is that too. Its size `null`: more than
   * any of the list, or no cable to the meter tells it.
   */
  readonly out: { readonly size: BomBreaker | null } | null;
  readonly leak: LeakGuard | null;
}

export interface WiringParts {
  readonly surge: SurgeAsked;
  /** The strings with an SPD at the panels: their way is long, and each has cables of its own there. */
  readonly atPanels: ReadonlySet<StringId>;
  readonly boxes: readonly BoxParts[];
  readonly boards: readonly (BoardParts & { readonly main: number })[];
  readonly mains: readonly BoardParts[];
  /** An SPD at the meter, past a long way to it. */
  readonly atMeter: boolean;
  /** What the power company asks for, in the order the power goes; also with no place for a case yet. */
  readonly cases: readonly {
    readonly kind: CompanyCase;
    /** `null`: the solar's power does not go through it, or no cable to the meter tells its size. */
    readonly size: SwitchPart | null;
  }[];
  /** The company's own meter: also with none on the picture yet. */
  readonly netMeter: boolean;
}

export function phasedParts({ wiring, worked, facts }: WiredAsk): readonly Phased[] {
  const sources = acSourcesOf(wiring, facts.supply);
  return worked.grid.map((part) => {
    const mine = sources.filter(({ id }) => part.from.includes(id));
    // A datasheet with neither kW nor amps tells no breaker: the smallest one would be a guess.
    const known = mine.every(({ amps }) => amps > 0);
    return { part: known ? part : { ...part, breakerA: null }, phases: phasesOn(mine) };
  });
}

/** Whether the solar's whole power goes through a case of the power company: the export device only reads it. */
export const powerGoesThrough = (kind: CompanyCase): boolean => kind !== 'controller';

const switchOf = (phased: Phased | undefined): SwitchPart | null =>
  phased === undefined ? null : { amps: phased.part.breakerA, poles: polesOf(phased.phases) };

/** The breakers of a board, those of one size together, the largest first. */
function breakersOf(
  parts: readonly Phased[],
  { breaker }: WiringMarketFacts,
): readonly BomBreaker[] {
  const sizes = new Map<string, BomBreaker>();
  for (const { part, phases } of parts) {
    const { breakerA: amps } = part;
    if (amps === null) continue;
    const poles = polesOf(phases);
    const key = `${amps}|${poles}`;
    const count = (sizes.get(key)?.count ?? 0) + 1;
    sizes.set(key, { count, kind: breakerKindOf(breaker, amps), amps, poles });
  }
  return [...sizes.values()].sort((a, b) => b.amps - a.amps);
}

/** The ACDBs that stand, and the main ones they end at. */
function boardParts(
  { cables, wiring, facts }: WiredAsk,
  parts: readonly Phased[],
): Pick<WiringParts, 'boards' | 'mains'> {
  const { boards, mains } = cables.stands;
  const leaves = (cable: CableName) =>
    breakersOf(
      parts.filter(({ part }) => part.cable === cable),
      facts,
    )[0] ?? null;
  const into = (goes: GridPart['goes'], from: readonly SourceId[]) =>
    parts.filter(({ part }) => part.goes === goes && part.from.every((id) => from.includes(id)));
  return {
    boards: boards.map(({ cable, from, main }) => {
      const fed = into('to_board', from);
      const out = mains.length === 0 ? 'meter' : cable;
      return {
        ...{ cable: out, from, main, breakers: breakersOf(fed, facts) },
        // The breaker of one inverter alone is the board's own: its power leaves by no second one.
        out: from.length > 1 ? { size: leaves(out) } : null,
        leak: leakGuardOf(wiring, facts, from),
      };
    }),
    mains: mains.map((_, nth) => {
      const from = boards.filter(({ main }) => main === nth).flatMap((each) => each.from);
      return {
        ...{ cable: 'meter' as const, from, breakers: breakersOf(into('to_main', from), facts) },
        ...{ out: { size: leaves('meter') }, leak: leakGuardOf(wiring, facts, from) },
      };
    }),
  };
}

/**
 * The SPDs at the ends of a long way that no ACDB stands at: each ACDB holds one. Past a long way to the
 * meter one stands there; and beside an inverter whose own is not enough, unless its ACDB is near and the meter far.
 */
function acSurges({ read, worked, facts, wiring }: WiredAsk) {
  const past = ({ metres }: GridPart) => metres / SPARE_TIMES > facts.surge.bothEndsPastM;
  const { far } = acSurgeWaysOf(wiring, worked, facts);
  const surge = surgeAskedOf(worked);
  const atMeter =
    far.size > 0 &&
    wiring.grid !== 'none' &&
    worked.grid.some((part) => part.goes === 'to_meter' && past(part));
  const beside = read.boxes.filter(({ box, spec }) => {
    if (!far.has(box.id) || surgeInside(spec?.surgeAc, surge)) return false;
    const toBoard = worked.grid.find(
      (part) => part.goes === 'to_board' && part.from.includes(box.id),
    );
    return !atMeter || (toBoard !== undefined && past(toBoard));
  });
  return { atMeter, beside: new Set(beside.map(({ box }) => box.id)) };
}

/** The fuse of the strings that need one: one size for all of them. */
function fuseOf(strings: readonly StringWork[]): NonNullable<BoxParts['dcdb']>['fuse'] {
  const needed = strings.flatMap(({ needsFuse, fuseA }) => (needsFuse ? [fuseA] : []));
  const sizes = needed.flatMap((amps) => amps ?? []);
  if (needed.length === 0) return null;
  return { amps: sizes.length < needed.length ? null : Math.max(...sizes) };
}

/** What stands with each inverter. */
function boxParts(
  ask: WiredAsk,
  parts: readonly Phased[],
  beside: ReadonlySet<BoxLoad['box']['id']>,
): readonly BoxParts[] {
  const dcBoxes = new Map(dcBoxesOf(ask).map(({ load, strings }) => [load.box.id, strings]));
  const works = new Map(ask.worked.boxes.map((work) => [work.box, work]));
  return ask.read.boxes.map((load): BoxParts => {
    const { box, inputs, strings } = load;
    const work = works.get(box.id);
    const used = inputs.filter((input) => input.strings.length > 0).length;
    const boxed = dcBoxes.get(box.id);
    const own = parts.find(({ part }) => part.goes === 'to_board' && part.from.includes(box.id));
    return {
      ...{ load, acSurge: beside.has(box.id) },
      dcdb:
        boxed === undefined
          ? null
          : {
              isolators: inputs.length === 0 ? null : used,
              fuse: fuseOf(boxed),
            },
      // In a room that panels lead to, their cable goes through an isolator where it enters the house.
      atDoor: work?.insideSwitch === true && strings.length > 0 ? Math.max(1, used) : 0,
      acSwitch: work?.acSwitch === true ? { size: switchOf(own) } : null,
    };
  });
}

/** The boxes, the boards and the cases of a wiring, with what is in each. */
export function wiringPartsOf(ask: WiredAsk, parts = phasedParts(ask)): WiringParts {
  const { cables, worked, facts, wiring } = ask;
  const combined = new Set(cables.combinerStands.flatMap(({ strings }) => strings));
  const far = worked.strings.filter(
    // A combiner is the SPD of its strings.
    ({ string, wayM }) => wayM > facts.surge.bothEndsPastM && !combined.has(string),
  );
  const { atMeter, beside } = acSurges(ask);
  const last = switchOf(parts.find(({ part }) => part.goes === 'to_meter'));
  return {
    surge: surgeAskedOf(worked),
    atPanels: new Set(far.map(({ string }) => string)),
    boxes: boxParts(ask, parts, beside),
    ...boardParts(ask, parts),
    atMeter,
    cases: companyCasesOf(facts, wiring).map((kind) => ({
      kind,
      size: powerGoesThrough(kind) ? last : null,
    })),
    netMeter: wiring.grid !== 'none',
  };
}

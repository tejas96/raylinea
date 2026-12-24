import type { ConduitRule, ConduitSize } from '../format/wiring-facts';
import {
  BOM_GROUPS,
  type BomGroup,
  type BomGroupName,
  type BomLine,
  type BomName,
  type BomPartName,
  type BomSpec,
  type BomUnit,
} from './bom';
import { SPARE_TIMES } from './wiring-protect-grid';

/**
 * How a line of the BOM is written: what comes in part by part is added up, and rounded up once at the end,
 * so ten short ways never become ten whole metres too many.
 */

/** What is bought more: a share of it, and at least so many. */
export interface Spare {
  readonly share: number;
  readonly least: number;
}
export const NO_SPARE: Spare = { share: 0, least: 0 };
/** Small parts that fall or break. */
export const SMALL_SPARE: Spare = { share: 0.05, least: 2 };
export const BOLT_SPARE: Spare = { share: 0.05, least: 0 };
export const BLOCK_SPARE: Spare = { share: 0.02, least: 0 };
/** As much as a cable has. */
export const CUT_SPARE: Spare = { share: SPARE_TIMES - 1, least: 0 };
export const BAG_SPARE: Spare = { share: 0.1, least: 1 };

/** What comes in for a line; what adds up is all of one part, one size and one spec. */
export interface Counted {
  readonly group: BomGroupName;
  /** The part without its size: `dc_red`. */
  readonly key: string;
  readonly name: BomName;
  readonly spec?: BomSpec | null;
  /** What the drawing needs, not rounded. */
  readonly amount: number;
  readonly spare?: Spare;
  readonly unit?: BomUnit;
  /** Lines of one part stand by it, the smallest first. */
  readonly rank?: number;
}

/** A part of our own list, by its size. */
export const partNamed = (
  part: BomPartName,
  size: string | null = null,
  cores: number | null = null,
): BomName => ({ of: 'part', part, size, cores });

/** A size of cable as the trade writes it. */
export const mm2Named = (mm2: number): string => `${mm2} mm²`;
export const mmNamed = (mm: number): string => `${mm} mm`;

/** Below this a whole number is itself: many small ways never add up to it exactly. */
const HAIR = 1e-6;
const whole = (amount: number): number => Math.ceil(amount - HAIR);

function lineOf(
  { name, spec, amount, spare = NO_SPARE, unit = 'nos' }: Counted,
  key: string,
): BomLine {
  const qty = whole(amount);
  // Of the amount itself, not of the rounded one: a short cable never gets a metre more for each rounding.
  const wastage = Math.max(spare.least, whole(amount * (1 + spare.share)) - qty);
  return { key, name, spec: spec ?? null, qty, wastage, order: qty + wastage, unit };
}

/** The groups of a BOM, each with its lines in the order they came in. */
export function bomGroupsOf(all: readonly Counted[]): readonly BomGroup[] {
  const sums = new Map<string, Counted>();
  for (const one of all) {
    if (one.amount <= HAIR) continue;
    const id = JSON.stringify([one.group, one.key, one.name, one.spec ?? null]);
    const had = sums.get(id);
    sums.set(id, had === undefined ? one : { ...had, amount: had.amount + one.amount });
  }
  const parts = new Map<string, Counted[]>();
  for (const one of sums.values()) {
    const key = `${one.group}/${one.key}`;
    const same = parts.get(key);
    if (same === undefined) parts.set(key, [one]);
    else same.push(one);
  }
  const lines = [...parts].flatMap(([key, same]) =>
    same
      .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
      .map((one, i) => ({
        group: one.group,
        line: lineOf(one, i === 0 ? key : `${key}/${i + 1}`),
      })),
  );
  return BOM_GROUPS.flatMap((group) => {
    const own = lines.flatMap((each) => (each.group === group ? [each.line] : []));
    return own.length === 0 ? [] : [{ group, lines: own }];
  });
}

/** Cables in pipes: so many of one thickness lie along so many metres. */
export interface Piped {
  readonly mm2: number;
  readonly cables: number;
  readonly metres: number;
}

/** The pipes some cables lie in, with a saddle each half metre; those too thick for one lie in one tray. */
export function pipesOf(
  group: 'dc' | 'ac',
  piped: readonly Piped[],
  { heldEveryM, ...rule }: ConduitRule,
): readonly Counted[] {
  const metres = new Map<number, number>();
  let trayM = 0;
  for (const { mm2, cables, metres: longM } of piped) {
    const pipe = rule[group].find((size: ConduitSize) => size.toMm2 >= mm2);
    if (pipe === undefined) trayM += longM;
    else {
      const pipes = Math.ceil(cables / pipe.holds);
      metres.set(pipe.mm, (metres.get(pipe.mm) ?? 0) + pipes * longM);
    }
  }
  const pipes = [...metres].flatMap(([mm, longM]) =>
    pipeOf(group, 'conduit', mm, longM, heldEveryM),
  );
  const tray: Counted = {
    ...{ group, key: 'tray', name: partNamed('tray'), amount: trayM, spare: CUT_SPARE, unit: 'm' },
  };
  return [...pipes, tray];
}

/** A pipe of one size with its saddles. */
export const pipeOf = (
  group: BomGroupName,
  part: 'conduit' | 'strip_conduit',
  mm: number,
  metres: number,
  heldEveryM: number,
): readonly Counted[] => {
  const [size, rank] = [mmNamed(mm), mm];
  return [
    {
      group,
      key: part,
      name: partNamed(part, size),
      amount: metres,
      spare: CUT_SPARE,
      unit: 'm',
      rank,
    },
    {
      ...{ group, key: `${part}_saddle`, name: partNamed('saddle', size), rank },
      ...{ amount: metres === 0 ? 0 : Math.ceil(metres / heldEveryM), spare: SMALL_SPARE },
    },
  ];
};

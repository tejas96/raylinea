import type { ConduitRule, ConduitSize } from '../format/wiring-facts';
import {
  BOM_GROUPS,
  type BomBreaker,
  type BomGroup,
  type BomGroupName,
  type BomLine,
  type BomName,
  type BomPlainPart,
  type BomSizedPart,
  type BomSpec,
  type BomUnit,
  type Spare,
} from './bom';
import { BOM_KEY_MAX } from './hand-bom';
import { SPARE_TIMES } from './wiring-protect-grid';

/**
 * How a line of the BOM is written: what comes in part by part is added up, and rounded up once at the end,
 * so ten short ways never become ten whole metres too many.
 */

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
  readonly part: string;
  readonly name: BomName;
  readonly make?: string;
  readonly item?: string | null;
  readonly spec?: BomSpec | null;
  /** What the drawing needs, not rounded. */
  readonly amount: number;
  readonly spare?: Spare;
  readonly unit?: BomUnit;
  /** Lines of one part stand by it, the smallest first. */
  readonly rank?: number;
}

/** A part of our own list, by itself or by its size. */
export const partNamed = (part: BomPlainPart): BomName => ({ of: 'part', part });
export const sizedPart = (part: BomSizedPart, size: string): BomName => ({
  of: 'part',
  part,
  size,
});

/** A size of cable as the trade writes it. */
export const mm2Named = (mm2: number): string => `${mm2} mm²`;
export const mmNamed = (mm: number): string => `${mm} mm`;

/** Below this a whole number is itself: many small ways never add up to it exactly. */
export const HAIR = 1e-6;
/** The whole things that cover an amount. */
export const whole = (amount: number): number => Math.max(0, Math.ceil(amount - HAIR));

/** A value of a name or a spec as a key writes it. */
const written = (value: unknown): string =>
  Array.isArray(value)
    ? value.map(written).join('+')
    : value !== null && typeof value === 'object'
      ? Object.values(value).map(written).join(',')
      : String(value);

/**
 * An ACDB by what the saved designs already call it: any large breaker an MCCB, and any leak guard by the
 * 100 mA it once had. Its amps tell the kinds apart.
 */
function acdbFacts({
  breakers,
  out,
  leak,
  surge,
}: Extract<BomSpec, { readonly kind: 'acdb' }>): readonly unknown[] {
  const called = (breaker: BomBreaker): BomBreaker =>
    breaker.kind === 'acb' ? { ...breaker, kind: 'mccb' } : breaker;
  return [breakers.map(called), out && called(out), leak && 100, surge];
}

/**
 * What of a spec makes a line another thing to buy. Each fact is named here, so one that a later release
 * adds to a spec leaves the keys of the designs already changed as they are.
 */
function factsOf(spec: BomSpec | null): readonly unknown[] {
  switch (spec?.kind) {
    case 'size':
      return [spec.size];
    case 'maker':
      return [spec.brand];
    case 'panel':
      return [spec.watt];
    case 'inverter':
      return [spec.acKw];
    case 'small':
      return [spec.acW];
    case 'optimiser':
      return [spec.inputW];
    case 'battery':
      return [spec.kwh];
    case 'bar':
      return [spec.section.grade, spec.barM];
    case 'cable':
      return [spec.metal, spec.xlpe];
    case 'dcdb':
      return [spec.isolators, spec.surge, spec.fuseA];
    case 'combiner':
      return [spec.strings, spec.switchA];
    case 'acdb':
      return acdbFacts(spec);
    case 'switch':
      return [spec.amps, spec.poles];
    case 'weight':
      return [spec.kgEach];
    case 'surge':
      return [spec.surge, spec.at];
    case 'bag':
      return [spec.kg];
    case undefined:
      return [];
  }
}

/** The key of a line: its part, then its name and its facts, never its place in the list. */
export function keyOf(part: string, { name, spec }: Pick<Counted, 'name' | 'spec'>): string {
  const called = name.of === 'model' ? [name.name] : 'size' in name ? [name.size] : [];
  const cores = name.of === 'part' && name.part === 'ac_cable' ? [name.cores] : [];
  return [part, ...called, ...cores, ...factsOf(spec ?? null).map(written)]
    .join('|')
    .slice(0, BOM_KEY_MAX);
}

/** What is needed of an amount in whole things, and what is bought more of it. */
export function wholeOf(amount: number, spare: Spare): Pick<BomLine, 'qty' | 'wastage'> {
  const qty = whole(amount);
  // Of the amount itself, not of the rounded one: a short cable never gets a metre more for each rounding.
  return { qty, wastage: Math.max(spare.least, whole(amount * (1 + spare.share)) - qty) };
}

function lineOf(
  { name, make, item, spec, amount, spare = NO_SPARE, unit = 'nos' }: Counted,
  part: string,
  key: string,
): BomLine {
  const { qty, wastage } = wholeOf(amount, spare);
  return {
    key,
    part,
    name,
    make: make ?? null,
    item: item ?? null,
    spec: spec ?? null,
    amount,
    spare,
    qty,
    wastage,
    order: qty + wastage,
    unit,
  };
}

/** The groups of a BOM, each with its lines in the order they came in. */
export function bomGroupsOf(all: readonly Counted[]): readonly BomGroup[] {
  const sums = new Map<string, Counted>();
  for (const one of all) {
    if (one.amount <= HAIR) continue;
    const id = JSON.stringify([one.group, one.part, one.name, one.spec ?? null]);
    const had = sums.get(id);
    sums.set(id, had === undefined ? one : { ...had, amount: had.amount + one.amount });
  }
  const parts = new Map<string, Counted[]>();
  for (const one of sums.values()) {
    const part = `${one.group}/${one.part}`;
    const same = parts.get(part);
    if (same === undefined) parts.set(part, [one]);
    else same.push(one);
  }
  const taken = new Map<string, number>();
  const lines = [...parts].flatMap(([part, same]) =>
    same
      .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
      .map((one) => {
        // Two models of one name whose datasheets differ in a fact no key holds: the second is told apart.
        const key = keyOf(part, one);
        const nth = (taken.get(key) ?? 0) + 1;
        taken.set(key, nth);
        return { group: one.group, line: lineOf(one, part, nth === 1 ? key : `${key}/${nth}`) };
      }),
  );
  return BOM_GROUPS.flatMap((group) => {
    const own = lines.flatMap((each) => (each.group === group ? [each.line] : []));
    return own.length === 0 ? [] : [{ group, lines: own }];
  });
}

/** Things that are counted by the piece and may fall. */
export const smallPart = (group: BomGroupName, part: BomPlainPart, amount: number): Counted => ({
  ...{ group, part, name: partNamed(part), amount, spare: SMALL_SPARE },
});
/** The same, for a cable of one size. */
export const smallSized = (
  group: BomGroupName,
  part: BomSizedPart,
  mm2: number,
  amount: number,
): Counted => ({
  ...{ group, part, name: sizedPart(part, mm2Named(mm2)), amount },
  ...{ spare: SMALL_SPARE, rank: mm2 },
});

/** Cables along so many metres, each by its thickness: they lie together in what holds them. */
export interface Piped {
  readonly mm2: readonly number[];
  readonly metres: number;
}

/** The pipe a cable goes in; none: too thick for any. */
export const conduitFor = (sizes: readonly ConduitSize[], mm2: number): ConduitSize | undefined =>
  sizes.find(({ toMm2 }) => toMm2 >= mm2);

/**
 * The pipes some cables lie in, with their saddles. Cables of two thicknesses that take one pipe share it;
 * those too thick for any lie in one tray.
 */
export function pipesOf(
  group: 'dc' | 'ac',
  piped: readonly Piped[],
  { heldEveryM, ...rule }: ConduitRule,
): readonly Counted[] {
  const metres = new Map<number, number>();
  let trayM = 0;
  for (const { mm2, metres: longM } of piped) {
    const inPipe = new Map<ConduitSize | undefined, number>();
    for (const each of mm2) {
      const pipe = conduitFor(rule[group], each);
      inPipe.set(pipe, (inPipe.get(pipe) ?? 0) + 1);
    }
    for (const [pipe, cables] of inPipe) {
      if (pipe === undefined) trayM += longM;
      else {
        const pipes = Math.ceil(cables / pipe.holds);
        metres.set(pipe.mm, (metres.get(pipe.mm) ?? 0) + pipes * longM);
      }
    }
  }
  const pipes = [...metres].flatMap(([mm, longM]) =>
    pipeOf(group, 'conduit', mm, longM, heldEveryM),
  );
  const tray: Counted = {
    ...{ group, part: 'tray', name: partNamed('tray'), amount: trayM, spare: CUT_SPARE, unit: 'm' },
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
      part,
      name: sizedPart(part, size),
      amount: metres,
      spare: CUT_SPARE,
      unit: 'm',
      rank,
    },
    {
      ...{ group, part: `${part}_saddle`, name: sizedPart('saddle', size), rank },
      ...{ amount: metres === 0 ? 0 : Math.ceil(metres / heldEveryM), spare: SMALL_SPARE },
    },
  ];
};

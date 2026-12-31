import { basisPoints, basisPointsOfShare } from '../money/basis-points';
import type { Bom, BomGroupName, BomLeftKind, BomLine } from '../studio/bom';
import { BOM_GROUPS, COUNTED_STEPS } from '../studio/bom';
import { namedAsStored } from '../studio/bom-stored-name';
import { bomWith } from '../studio/bom-with';
import { BATTERY_CHEMISTRIES } from '../studio/device-sheets';
import type { StudioDocument } from '../studio/document';
import type { BomOwn } from '../studio/hand-bom';
import { kwpShown } from '../studio/panel-size';
import type { StudioPanels } from '../studio/panels';
import { panelsYearOf } from '../studio/panels-year';
import type { ShownBom, ShownLine } from '../studio/shown-bom';
import type { DesignLosses } from '../studio/year-loss';
import type { ProposalDesign, ProposalExtra } from './design-facts';
import { sizeRead } from './design-parts';
import type { SystemType } from './system-type';
import { PROPOSAL_LIMITS } from './vocabulary';

/**
 * What a proposal takes from a design as it is saved and counted, but for its money. The size is the sum that
 * its own screen shows. On the kernel's side: it lays what a person changed over the count.
 */

/** A design as it was counted: its lines before any change of a person, which are in the drawing. */
export interface CountedDesign {
  readonly energy: {
    readonly months: readonly number[] | null;
    readonly yearlyFallPercent?: number | null | undefined;
    readonly losses?: DesignLosses | undefined;
  } | null;
  readonly lines: readonly (Omit<BomLine, 'amount' | 'spare'> & {
    readonly group: BomGroupName;
  })[];
  readonly left: Bom['left'];
}

export interface ProposedDesign
  extends Pick<
    ProposalDesign,
    | 'capacityKw'
    | 'panels'
    | 'monthlyKwh'
    | 'yearlyFall'
    | 'losses'
    | 'systemType'
    | 'battery'
    | 'extras'
  > {
  /** The BOM as a person reads it. */
  readonly bom: ShownBom;
  /** It counts all it is made of: a price of it would not be too low. */
  readonly finished: boolean;
}

/** Work of a size nobody knows yet. The other kinds are small, and the BOM says them. */
const WAITS_FOR: readonly BomLeftKind[] = ['no_steel', 'by_engineer', 'no_size', 'no_way'];
export const BATTERY_PART = 'inverters/battery';
const INVERTER_PARTS: readonly string[] = ['inverters/inverter', 'inverters/small_inverter'];

function bomCounted({ lines, left }: CountedDesign): Bom {
  const groups = [...new Set(lines.map(({ group }) => group))].map((group) => ({
    group,
    lines: lines
      .filter((line) => line.group === group)
      // What it was before it was rounded up is for the count alone, which is done.
      .map(({ group: _group, ...line }) => ({
        ...{ ...line, amount: line.qty, spare: { share: 0, least: 0 } },
      })),
  }));
  return { groups, items: lines.length, left };
}

/** All the batteries the company sells as one, where a proposal can state it. */
function batteryOf(
  lines: readonly ShownLine[],
  { wiring }: Pick<StudioDocument, 'wiring'>,
): ProposalDesign['battery'] {
  const [first] = wiring?.batteries ?? [];
  if (first === undefined) return null;
  const chemistry = BATTERY_CHEMISTRIES.find((known) => known === first.spec.chemistry);
  const sold = lines.flatMap((line) =>
    line.from === 'design' && line.counts && line.line.part === BATTERY_PART ? [line] : [],
  );
  if (sold.length === 0) return 'not_sold';
  const capacityKwh = sold.reduce(
    (sum, { spec, qty }) =>
      spec?.kind === 'battery' ? sum + (sizeRead(spec.kwh) ?? 0) * qty : sum,
    0,
  );
  const { min, max } = PROPOSAL_LIMITS.batteryKwh;
  const stated = Math.round(capacityKwh * 100) / 100;
  if (chemistry === undefined || stated < min || stated > max) return 'in_system';
  return { capacityKwh: stated, chemistry };
}

/** Small inverters stand on the strings, and are no boxes. */
function systemTypeOf({ wiring }: Pick<StudioDocument, 'wiring'>): SystemType | null {
  if (wiring === undefined || (wiring.boxes.length === 0 && wiring.strings.length === 0)) {
    return null;
  }
  if (wiring.grid === 'none') return 'off_grid';
  return (wiring.batteries ?? []).length > 0 ? 'hybrid' : 'on_grid';
}

/** An item of our own list is called by what it is: a spare panel is no other model for the customer to read. */
function extraOf({ name, option, named }: BomOwn): ProposalExtra | null {
  if (name !== undefined) return { of: 'typed', name };
  if (option !== undefined) return { of: 'option', option };
  return named === undefined ? null : { of: 'named', name: named };
}

const extrasOf = (lines: readonly ShownLine[]): readonly ProposalExtra[] =>
  lines.flatMap(({ from, own, counts }) => {
    const extra = from === 'own' && own.told && counts ? extraOf(own) : null;
    return extra === null ? [] : [extra];
  });

/** An extra as a line of the BOM is called (`studioBomWords`). */
export function extraNamed(extra: ProposalExtra): Pick<ShownLine, 'name' | 'words'> {
  switch (extra.of) {
    case 'typed':
      return { name: null, words: { name: extra.name } };
    case 'option':
      return { name: { of: 'option', option: extra.option }, words: {} };
    default:
      return { name: namedAsStored(extra.name).name, words: {} };
  }
}

/** How big a design is, as its own screens say it; `null` with no panels, or panels of no size. */
export function designSizeOf({
  rows,
  kinds,
}: Pick<StudioPanels, 'rows' | 'kinds'>): Pick<ProposalDesign, 'capacityKw' | 'panels'> | null {
  const { count: panels, kw } = panelsYearOf({
    ...{ rows, kinds, kwhPerKwp: null },
    worthsOf: () => undefined,
  });
  const capacityKw = kwpShown(kw);
  return panels === 0 || capacityKw <= 0 ? null : { capacityKw, panels };
}

/** `null`: it has no panels, and a proposal of nothing is none. */
export function proposedOf(
  document: StudioDocument,
  counted: CountedDesign,
): ProposedDesign | null {
  const size = document.panels === undefined ? null : designSizeOf(document.panels);
  if (size === null) return null;
  const bom = bomWith(bomCounted(counted), document.bom ?? {}, new Set(COUNTED_STEPS));
  const lines = bom.groups.flatMap((group) => group.lines);
  const fall = counted.energy?.yearlyFallPercent;
  const has = (is: (line: CountedDesign['lines'][number]) => boolean) => counted.lines.some(is);
  return {
    ...size,
    bom,
    monthlyKwh: counted.energy?.months ?? null,
    yearlyFall: fall == null ? null : basisPoints(basisPointsOfShare(fall)),
    losses: counted.energy?.losses ?? null,
    systemType: systemTypeOf(document),
    battery: batteryOf(lines, document),
    extras: extrasOf(lines),
    finished:
      has(({ part }) => INVERTER_PARTS.includes(part)) &&
      has(({ group }) => group === 'mms') &&
      // A line of a group this release does not know is in no sum of it.
      !has(({ group }) => !BOM_GROUPS.includes(group)) &&
      !counted.left.some(({ kind, count: n }) => n > 0 && WAITS_FOR.includes(kind)),
  };
}

import type { ResolvedCatalogItem } from '../catalog/resolve';
import type { BatteryChemistry } from '../studio/device-sheets';
import { BOM_NAME_MAX } from '../studio/hand-bom';
import { kwOfPanels, kwpShown } from '../studio/panel-size';
import type { DesignLine, ShownBom } from '../studio/shown-bom';
import { DESIGN_PART_TIER, isDesignPart } from './design-facts';
import type { ComponentLine, ProposalFieldSet } from './field-set';

/**
 * The panels, the inverters and the batteries of a design as the lines a proposal prints. Their count is what
 * the drawing has: a spare one is bought, and never built. A model a person bought in place of the drawn one is
 * the one the customer gets, by the name they typed.
 */

/** What the catalog says of an item, beyond what the design kept of it. */
export type PartItem = Pick<ResolvedCatalogItem, 'id' | 'source' | 'spec' | 'certifications'>;

export interface PartsAsk {
  readonly itemOf: (id: string) => PartItem | undefined;
  /** `25-year warranty`, in the document's language. */
  readonly warrantyOf: (years: number) => string;
  /** Of the design's battery, where the catalog does not say. */
  readonly chemistry: BatteryChemistry | null;
}

const WATTS_PER_KW = 1000;

/** A size as the device sent it: one that is none is not known, and the paper then says none. */
export const sizeRead = (size: number | null | undefined): number | null =>
  typeof size === 'number' && Number.isFinite(size) && size > 0 ? size : null;
const PHASES = [1, 3] as const;

function baseOf(line: DesignLine, { itemOf, warrantyOf }: PartsAsk) {
  const { words, line: drawn } = line;
  // Another model than the drawn one is no item of the catalog that anybody knows of.
  const item = words.name === undefined && drawn.item !== null ? itemOf(drawn.item) : undefined;
  const named = drawn.name.of === 'model' ? drawn.name.name : drawn.key;
  const spec = item?.spec;
  const years = spec !== undefined && 'warrantyYears' in spec ? spec.warrantyYears : undefined;
  return {
    item,
    base: {
      brand: (words.name ?? named).slice(0, BOM_NAME_MAX),
      description: null,
      source: item?.source ?? 'custom',
      catalogItemId: item?.id ?? null,
      savedPartId: null,
      tier: DESIGN_PART_TIER,
      certifications: item?.certifications ?? [],
    },
    warranty: years === undefined ? null : warrantyOf(years),
  } as const;
}

function partOf(shown: DesignLine, ask: PartsAsk): readonly ComponentLine[] {
  const { spec } = shown.line;
  const { item, base, warranty } = baseOf(shown, ask);
  const count = Math.round(shown.qty);
  if (count < 1) return [];
  switch (spec?.kind) {
    case 'panel': {
      const technology = item?.spec.kind === 'panel' ? item.spec.technology : null;
      return [
        { ...base, category: 'panel', count, wattPeak: sizeRead(spec.watt), technology, warranty },
      ] as const;
    }
    case 'inverter':
      return [
        {
          ...{ ...base, category: 'inverter', count, warranty },
          capacityKw: sizeRead(spec.acKw),
          ...{ inverterType: null, phases: PHASES.find((known) => known === spec.phases) ?? null },
        },
      ];
    case 'small': {
      const watt = sizeRead(spec.acW);
      const capacityKw = watt === null ? null : watt / WATTS_PER_KW;
      return [
        {
          ...{ ...base, category: 'inverter', count, capacityKw, warranty },
          ...{ inverterType: null, phases: null },
        },
      ];
    }
    case 'battery': {
      const kwh = sizeRead(spec.kwh);
      const chemistry = item?.spec.kind === 'battery' ? item.spec.chemistry : ask.chemistry;
      return [
        {
          ...{ ...base, category: 'battery', count: null, warranty },
          capacityKwh: kwh === null ? null : kwh * count,
          ...{ chemistry, chemistryCustom: null },
        },
      ];
    }
    default:
      return [];
  }
}

/** The parts of a design's BOM that a proposal prints, in its order: one whose tick is off is not sold. */
export function designPartsOf(bom: ShownBom, ask: PartsAsk): readonly ComponentLine[] {
  return bom.groups
    .flatMap(({ lines }) => lines)
    .flatMap((line) => (line.from === 'design' && line.counts ? partOf(line, ask) : []));
}

/**
 * The size an incentive counts: the panels' own, where the size that stands is a design's, which is rounded to be
 * shown.
 */
export function claimedKwOf({
  system: { capacityKw },
  components,
}: Pick<ProposalFieldSet, 'system' | 'components'>): number | null {
  const watts = components.reduce(
    (sum, line) =>
      line.category === 'panel' && isDesignPart(line)
        ? sum + (line.count ?? 0) * (line.wattPeak ?? 0)
        : sum,
    0,
  );
  const kw = kwOfPanels(1, watts);
  return capacityKw !== null && kwpShown(kw) === capacityKw ? kw : capacityKw;
}

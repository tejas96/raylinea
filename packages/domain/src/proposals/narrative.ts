import type { ComponentCategory } from './component-category';
import { isDesignPart } from './design-facts';
import type { ComponentLine, ProposalFieldSet, ProposalPhase } from './field-set';
import type { SystemType } from './system-type';
import { PROPOSAL_LIMITS } from './vocabulary';

/**
 * The document's narrative, as slots over the version's own facts. The
 * words are `packages/i18n`'s templates; this decides which lines exist and what fills them — a
 * line whose fact is absent is left out, so no sentence states what the version does not hold.
 */

/** One line of *Included in this price*, with the facts its template takes. */
export type IncludedLine =
  | { readonly kind: 'panels_and_inverter'; readonly panelCount: number }
  | { readonly kind: 'structure_cables_electrical' }
  | { readonly kind: 'battery'; readonly capacityKwh: number }
  | { readonly kind: 'commissioning' }
  | { readonly kind: 'maintenance_free' }
  | { readonly kind: 'maintenance_years'; readonly years: number };

/**
 * How many units of one section the system has: all of the design's, else those of the first brand picked — the
 * others are alternatives to it. `null` until counted.
 */
export function sectionCountOf(section: readonly ComponentLine[]): number | null {
  const designed = section.filter(isDesignPart);
  if (designed.length === 0) return section[0]?.count ?? null;
  return designed.reduce<number | null>(
    (sum, { count }) => (sum === null || count === null ? null : sum + count),
    0,
  );
}

export const panelCountOf = (components: readonly ComponentLine[]): number | null =>
  sectionCountOf(components.filter((line) => line.category === 'panel'));

/**
 * *Included in this price*, in print order: the panels and the inverter where both are picked and
 * the panels are counted; the structure, cables and electrical parts where all three are picked;
 * the battery where one is; commissioning where the price includes it; the maintenance plan where
 * there is one.
 */
export function includedInPrice(
  fields: Pick<ProposalFieldSet, 'system' | 'components'>,
): readonly IncludedLine[] {
  const has = (category: string) => fields.components.some((line) => line.category === category);
  const panelCount = panelCountOf(fields.components);
  const lines: IncludedLine[] = [];
  if (panelCount !== null && has('inverter'))
    lines.push({ kind: 'panels_and_inverter', panelCount });
  if (has('structure') && has('cable') && has('electrical')) {
    lines.push({ kind: 'structure_cables_electrical' });
  }
  if (fields.system.battery !== null && has('battery')) {
    lines.push({ kind: 'battery', capacityKwh: fields.system.battery.capacityKwh });
  }
  if (fields.system.commissioningIncluded) lines.push({ kind: 'commissioning' });
  const { maintenance } = fields.system;
  if (maintenance.kind === 'free') lines.push({ kind: 'maintenance_free' });
  if (maintenance.kind === 'years') {
    lines.push({ kind: 'maintenance_years', years: maintenance.years });
  }
  return lines;
}

/** What the cover's one line about the system takes; `null` until the system has a size. */
export interface CoverLineFacts {
  readonly capacityKw: number;
  readonly systemType: SystemType;
  /** The customer pays for the power, not the system. */
  readonly paysForPower: boolean;
}

export function coverLineFacts(
  fields: Pick<ProposalFieldSet, 'system' | 'company'>,
): CoverLineFacts | null {
  const { capacityKw, systemType } = fields.system;
  if (capacityKw === null) return null;
  return {
    capacityKw,
    systemType,
    paysForPower: fields.company.proposalType === 'customer_pays_for_power',
  };
}

/**
 * Whether the brands of a section are alternatives: the customer gets one of them. The design's own
 * parts are all of them in the system, so they are none until a person picks a brand beside them.
 */
export function readsAsAlternatives(section: readonly Pick<ComponentLine, 'tier'>[]): boolean {
  return section.length > 1 && !section.every(isDesignPart);
}

const sectionsOf = ({
  components,
}: Pick<ProposalFieldSet, 'components'>): readonly (readonly ComponentLine[])[] => {
  const sections = new Map<ComponentCategory, ComponentLine[]>();
  for (const line of components) {
    sections.set(line.category, [...(sections.get(line.category) ?? []), line]);
  }
  return [...sections.values()];
};

/** Whether any section holds alternatives: the document then says the customer gets one of them. */
export const namesAlternatives = (fields: Pick<ProposalFieldSet, 'components'>): boolean =>
  sectionsOf(fields).some(readsAsAlternatives);

/** Whether a design has several models in a section: two brands named are then not always a choice. */
export const namesSeveralTogether = (fields: Pick<ProposalFieldSet, 'components'>): boolean =>
  sectionsOf(fields).some((section) => section.filter(isDesignPart).length > 1);

/** Whether a section may take one more brand: the limit is on what a person picks, never on a design's parts. */
export function takesOneMoreBrand(section: readonly Pick<ComponentLine, 'tier'>[]): boolean {
  return brandsPicked(section) < PROPOSAL_LIMITS.brandsPerCategory;
}

/** How many of a section's brands a person picked. */
export const brandsPicked = (section: readonly Pick<ComponentLine, 'tier'>[]): number =>
  section.filter((line) => !isDesignPart(line)).length;

/**
 * The working days the timeline adds up to — the timeline page's opening line — or `null` where
 * any step states none: a total is never printed over a gap.
 */
export function timelineDays(timeline: readonly ProposalPhase[]): number | null {
  let days = 0;
  for (const phase of timeline) {
    if (phase.durationDays === null) return null;
    days += phase.durationDays;
  }
  return timeline.length === 0 ? null : days;
}

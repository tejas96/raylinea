import type { OptionalSpecPath } from './spec-shapes';
import { SPEC_FIELDS, type SpecField } from './specs';
import type { ComponentKind } from './vocabulary';

/**
 * Where an optional fact stands in the form, so that an inverter's many facts never read as one
 * long list: what the item is, the panels' side, the grid's side, the battery, and the box itself.
 */
export const SPEC_GROUPS = ['other', 'solar', 'grid', 'battery', 'box'] as const;
export type SpecGroup = (typeof SPEC_GROUPS)[number];

/** Each fact's group, in the order the form shows them. A fact with no place here does not compile. */
const GROUP_OF: {
  readonly [Kind in ComponentKind]: Readonly<Record<OptionalSpecPath<Kind>, SpecGroup>>;
} = {
  panel: {
    tempCoeffPmaxPct: 'other',
    bifacialityPct: 'other',
    warrantyYears: 'other',
    weightKg: 'other',
    maxSystemV: 'other',
    maxFuseA: 'other',
    firstYearFallPct: 'other',
    yearlyFallPct: 'other',
  },
  inverter: {
    sort: 'other',
    warrantyYears: 'other',
    'mppt.maxShortCircuitA': 'solar',
    maxPanelKw: 'solar',
    startV: 'solar',
    fullPowerMinV: 'solar',
    fullPowerMaxV: 'solar',
    'smallInputs.count': 'solar',
    'smallInputs.stringsPerMppt': 'solar',
    'smallInputs.maxCurrentA': 'solar',
    'smallInputs.maxShortCircuitA': 'solar',
    dcSwitch: 'solar',
    surgeDc: 'solar',
    maxAcA: 'grid',
    acV: 'grid',
    surgeAc: 'grid',
    'battery.minV': 'battery',
    'battery.maxV': 'battery',
    'battery.maxA': 'battery',
    'battery.maxKw': 'battery',
    backupKw: 'battery',
    sideBySideBackup: 'battery',
    widthMm: 'box',
    heightMm: 'box',
    depthMm: 'box',
    weightKg: 'box',
    ip: 'box',
    outdoor: 'box',
    'clearance.aboveMm': 'box',
    'clearance.belowMm': 'box',
    'clearance.sideMm': 'box',
    'clearance.frontMm': 'box',
  },
  battery: {
    worksWith: 'other',
    maxModules: 'other',
    warrantyYears: 'other',
    side: 'grid',
    phases: 'grid',
    backupSwitch: 'grid',
    maxSolarKw: 'grid',
    minV: 'battery',
    maxV: 'battery',
    maxA: 'battery',
    dcBreaker: 'battery',
    ip: 'box',
    outdoor: 'box',
    'clearance.aboveMm': 'box',
    'clearance.belowMm': 'box',
    'clearance.sideMm': 'box',
    'clearance.frontMm': 'box',
  },
  micro_inverter: {
    warrantyYears: 'other',
    panels: 'solar',
    minPanelW: 'solar',
    maxPanelW: 'solar',
    minV: 'solar',
    maxV: 'solar',
    maxDcV: 'solar',
    maxDcA: 'solar',
    maxShortCircuitA: 'solar',
    phases: 'grid',
    maxAcA: 'grid',
    acV: 'grid',
    maxOnLine: 'grid',
  },
  optimiser: {
    does: 'other',
    worksWith: 'other',
    warrantyYears: 'other',
    panels: 'solar',
    everyPanel: 'solar',
    minV: 'solar',
    maxV: 'solar',
    maxA: 'solar',
    fixedV: 'solar',
    minInString: 'solar',
    maxInString: 'solar',
    maxStringKw: 'solar',
  },
};

/** One group of a kind's optional facts, each fact with what its field must take. */
export interface SpecFieldGroup {
  readonly group: SpecGroup;
  readonly fields: readonly SpecField[];
}

/** A kind's optional facts, group by group. */
export function optionalGroupsOf(kind: ComponentKind): readonly SpecFieldGroup[] {
  const placed = Object.entries<SpecGroup>(GROUP_OF[kind]);
  return SPEC_GROUPS.flatMap((group) => {
    const fields = placed.flatMap(([path, of]) =>
      of === group ? SPEC_FIELDS[kind].filter((field) => field.path === path) : [],
    );
    return fields.length === 0 ? [] : [{ group, fields }];
  });
}

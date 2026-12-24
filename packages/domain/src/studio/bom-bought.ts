import { METAL_KG_M3, type SteelSection } from '../format/steel-facts';
import type { BomLine, BomName, BomSpec } from './bom';
import { mm2Named } from './bom-lines';
import type { BomChange, BomSize } from './hand-bom';
import { steelSectionName } from './steel-section-name';

/** A line in the size and the metal a person has it bought in, whatever the drawings show. */

/** The grade every aluminium section of ours comes in. */
export const ALUMINIUM_GRADE = 'AA6063-T6';

const inAluminium = (section: SteelSection): SteelSection => ({
  ...section,
  mat: 'aluminium',
  grade: ALUMINIUM_GRADE,
  kgM: (section.kgM * METAL_KG_M3.aluminium) / METAL_KG_M3.steel,
});

/** Whether a line is in this size already. */
export function inSize({ name, spec }: Pick<BomLine, 'name' | 'spec'>, size: BomSize): boolean {
  if ('section' in size) {
    return (
      spec?.kind === 'bar' && steelSectionName(spec.section) === steelSectionName(size.section)
    );
  }
  const metal = spec?.kind === 'cable' ? spec.metal : 'copper';
  return 'size' in name && name.size === mm2Named(size.mm2) && metal === size.metal;
}

export interface Bought {
  readonly name: BomName;
  readonly spec: BomSpec | null;
}

type AsBought = Pick<BomChange, 'size' | 'metal' | 'kgEach'>;

type Bar = Extract<BomSpec, { readonly kind: 'bar' }>;

/** A bar in the section, the metal and the weight a person gave it. */
function barAs(spec: Bar, { size, metal, kgEach }: AsBought, order: number): Bar {
  const drawn = size !== undefined && 'section' in size ? size.section : spec.section;
  const section = metal === 'aluminium' && drawn.mat === 'steel' ? inAluminium(drawn) : drawn;
  return {
    ...{ ...spec, section, coat: section.mat === 'steel' ? spec.coat : null },
    kg: (kgEach ?? section.kgM * spec.barM) * order,
  };
}

const sizeSaid = (size: BomSize): string =>
  'mm2' in size ? mm2Named(size.mm2) : steelSectionName(size.section);

/** A line's name and facts as it is bought, its kilos those of `order` bars. */
export function boughtAs(
  { name, spec }: Pick<BomLine, 'name' | 'spec'>,
  as: AsBought,
  order: number,
): Bought {
  const { size } = as;
  const called = size !== undefined && 'size' in name ? { ...name, size: sizeSaid(size) } : name;
  if (spec?.kind === 'bar') return { name: called, spec: barAs(spec, as, order) };
  const metal = size !== undefined && 'mm2' in size ? size.metal : null;
  if (spec?.kind !== 'cable' || metal === null) return { name: called, spec };
  return { name: called, spec: { ...spec, metal } };
}

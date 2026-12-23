import type { FactPath, InverterFacts } from './wiring';

/** A fact of a datasheet by its dotted name (`FactPath`), read and written. */

type Named = Readonly<Record<string, unknown>>;

/** The number of a fact; `null` where the sheet has none there. */
export function factOf(spec: InverterFacts, path: FactPath): number | null {
  const [top = '', under] = path.split('.');
  const fact = (spec as unknown as Named)[top];
  const value =
    under === undefined || typeof fact !== 'object' || fact === null
      ? fact
      : (fact as Named)[under];
  return typeof value === 'number' ? value : null;
}

/** The facts with one set or taken out; as they are where it has no place. */
export function factSet(spec: InverterFacts, path: FactPath, value: number | null): InverterFacts {
  const [top = '', under] = path.split('.');
  const facts = spec as unknown as Named;
  if (under === undefined) return { ...facts, [top]: value } as unknown as InverterFacts;
  const group = facts[top];
  if (typeof group !== 'object' || group === null) return spec;
  const { [under]: _was, ...rest } = group as Named;
  const next = value === null ? rest : { ...rest, [under]: value };
  return { ...facts, [top]: next } as unknown as InverterFacts;
}

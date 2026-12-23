import { isSmall, type StudioWiring } from '@raylinea/domain';
import type { InverterOffered } from './inverter-kind-of';

/** An inverter's name as a person reads it, and its kW. */
export interface InverterNamed {
  readonly brand: string;
  readonly model: string;
  readonly kw: number | null;
  /** A small one: it stands under a panel, or under a few. */
  readonly small?: true;
}

/** An inverter's name and its kW; a catalog's one and a design's one read alike. */
export const inverterNamed = ({
  brand,
  model,
  spec,
}: Pick<InverterOffered, 'brand' | 'model' | 'spec'>): InverterNamed => ({
  ...{ brand, model },
  kw: ('acKw' in spec ? spec.acKw : null) ?? null,
  ...(isSmall(spec) ? { small: true } : {}),
});

/** The one model that every inverter with strings is of; `null` with several, or with small ones alone. */
export function oneModelOf({ models }: StudioWiring): InverterNamed | null {
  const [first, ...rest] = models.filter(({ spec }) => !isSmall(spec));
  return first === undefined || rest.length > 0 ? null : inverterNamed(first);
}

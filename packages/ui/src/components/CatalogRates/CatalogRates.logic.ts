/** A typed decimal as a field's figure; `''` is unset, never `0`. */
export const figureOf = (typed: string): number | undefined =>
  typed === '' ? undefined : Number(typed);

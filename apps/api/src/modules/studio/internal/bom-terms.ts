import { BOUGHT_FIELDS, type BoughtTerms, type StandingTerms, sameTerm } from '@raylinea/domain';

/** What a change of a thing's terms meets, and what it writes: decided on what stands under the lock. */

type Set = { readonly [F in keyof BoughtTerms]?: BoughtTerms[F] | undefined };

export interface TermsChange {
  readonly on: keyof StandingTerms;
  readonly field: keyof BoughtTerms;
}

/**
 * The first thing that is no longer as the person saw it, among what their change writes over; `null` where
 * nothing is lost by it. What already stands as they want it is no loss: it is their own change, sent again.
 */
export function firstChange(
  now: StandingTerms,
  seen: StandingTerms,
  set: Set,
  keep: boolean,
): TermsChange | null {
  for (const field of BOUGHT_FIELDS) {
    const to = set[field];
    if (to === undefined) continue;
    const moved = (on: keyof StandingTerms) =>
      !sameTerm(field, now[on][field], seen[on][field]) && !sameTerm(field, now[on][field], to);
    if (moved('design')) return { on: 'design', field };
    if (keep && to !== null && moved('saved')) return { on: 'saved', field };
  }
  return null;
}

/** Nothing else on that side changed since: whoever wrote the row last wrote this too. */
export const changedAlone = (
  now: StandingTerms,
  seen: StandingTerms,
  { on, field }: TermsChange,
): boolean =>
  BOUGHT_FIELDS.every((each) => each === field || sameTerm(each, now[on][each], seen[on][each]));

/** What is written of a change, on each side, once what already stands so is left out. */
export function withSet(
  now: StandingTerms,
  set: Set,
  keep: boolean,
): { readonly typed: Partial<BoughtTerms>; readonly saved: Partial<BoughtTerms> } {
  const typed: { -readonly [F in keyof BoughtTerms]?: string | null } = {};
  const saved: { -readonly [F in keyof BoughtTerms]?: string | null } = {};
  for (const field of BOUGHT_FIELDS) {
    const to = set[field];
    if (to === undefined) continue;
    if (!sameTerm(field, now.design[field], to)) typed[field] = to;
    // Nothing is taken from the company by a design that goes back to it.
    if (keep && to !== null && !sameTerm(field, now.saved[field], to)) saved[field] = to;
  }
  return { typed, saved };
}

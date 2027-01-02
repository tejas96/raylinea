import { z } from 'zod';

/** Where a fact of the pack was read, and whether that page can prove it. */
export interface PackSource {
  /** The fact by its place in the pack: `address.postCode`, `tax.rates.solarGoods`. */
  readonly fact: string;
  /** The page, or `null` for what is known without one. */
  readonly url: string | null;
  /** The day it was read, as `YYYY-MM-DD`. */
  readonly readOn: string;
  /** Not read in a law, at an office or at a standards body: somebody has to confirm it. */
  readonly unproven: boolean;
  /** What to ask or to look at again. */
  readonly note: string | null;
}

export const SOURCES_SCHEMA: z.ZodType<readonly PackSource[], z.ZodTypeDef, unknown> = z
  .array(
    z.object({
      fact: z.string(),
      url: z.string().nullable(),
      readOn: z.string(),
      unproven: z.boolean(),
      note: z.string().nullable(),
    }),
  )
  .default([]);

/** Facts read on one day, as a market's files write them: `read.proven('address.postCode', 'https://…')`. */
export function readingOf(readOn: string) {
  return {
    proven: (fact: string, url: string, note: string | null = null): PackSource => ({
      fact,
      url,
      readOn,
      unproven: false,
      note,
    }),
    unproven: (fact: string, url: string | null, note: string | null = null): PackSource => ({
      fact,
      url,
      readOn,
      unproven: true,
      note,
    }),
  };
}

/** What somebody still has to confirm, in the order of the pack. */
export function factsToConfirm(sources: readonly PackSource[]): readonly PackSource[] {
  return sources.filter(({ unproven }) => unproven);
}

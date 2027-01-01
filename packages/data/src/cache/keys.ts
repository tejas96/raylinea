/**
 * The query keys that no company owns. A company's read is keyed by `useCompanyRead`: the company, then
 * the person who reads, then the module's own words. So nothing is ever shown to another company, or to
 * somebody with other rights.
 */
export const queryKeys = {
  /** A market's published pack: reference data with no company's fact in it, so keyed by market alone. */
  marketPack: (marketCode: string) => ['market', marketCode, 'pack'] as const,
  markets: () => ['market'] as const,
  me: () => ['me'] as const,
  /** What belongs to the person, whatever company they work in. */
  own: (personId: string, name: string) => ['own', personId, name] as const,
  company: (companyId: string, memberId: string, name: readonly unknown[]) =>
    ['company', companyId, memberId, ...name] as const,
} as const;

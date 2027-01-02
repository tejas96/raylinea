/**
 * The query keys that no company owns. A company's read is keyed by `useCompanyRead`: the company, then
 * the member who reads, then the module's own words. Each call carries that member too, and the api
 * refuses one that the session has left (`transport/transport.ts`): so an answer under a key is always that
 * company's, also when another window of the browser went on to another one.
 */
export const queryKeys = {
  /** A market's published pack: reference data with no company's fact in it, so keyed by market alone. */
  marketPack: (marketCode: string) => ['market', marketCode, 'pack'] as const,
  markets: () => ['market'] as const,
  me: () => ['me'] as const,
  signInHelp: () => ['sign-in-help'] as const,
  /** What belongs to the person, whatever company they work in. */
  own: (personId: string, name: string) => ['own', personId, name] as const,
  company: (companyId: string, memberId: string, name: readonly unknown[]) =>
    ['company', companyId, memberId, ...name] as const,
} as const;

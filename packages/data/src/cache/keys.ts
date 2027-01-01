/**
 * Every query key. Centralised because scattered keys are how two screens end
 * up unable to invalidate each other's cache. A company's read leads with its id, so one person's
 * facts are never served under another company; a module adds its own prefix here.
 */
export const queryKeys = {
  tenant: (tenantId: string) => ['tenant', tenantId] as const,
  /** A market's published pack: reference data with no company's fact in it, so keyed by market alone. */
  marketPack: (marketCode: string) => ['market', marketCode, 'pack'] as const,
} as const;

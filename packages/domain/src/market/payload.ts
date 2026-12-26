import { withReleaseBeforeDetections } from '../pricing/release-before';
import { PACK_KEYS, type PackKey, TENANT_READABLE_KEYS, type TenantReadableKey } from './keys';
import type { MarketPack } from './pack';

/**
 * The ONE stored column of a pack version: every property a `PACK_KEYS` name, an
 * unauthored key absent rather than null. The interiors are opaque here — typed code
 * is the only writer today, so a read doubts the envelope and not the values.
 */
export type PackPayload = Partial<Record<PackKey, unknown>>;

/** A pack's authored keys, in `PACK_KEYS` order, as the payload the store keeps. */
export function payloadOf(pack: MarketPack): PackPayload {
  const authored = new Map<string, unknown>(Object.entries(pack));
  const payload: PackPayload = {};
  for (const key of PACK_KEYS) {
    if (authored.has(key)) payload[key] = authored.get(key);
  }
  payload.priceBook = withReleaseBeforeDetections(pack.priceBook);
  return payload;
}

/** The part of a payload a tenant-facing read may serve: never the book. */
export function tenantReadablePayload(
  payload: PackPayload,
): Partial<Record<TenantReadableKey, unknown>> {
  const served: Partial<Record<TenantReadableKey, unknown>> = {};
  for (const key of TENANT_READABLE_KEYS) {
    if (Object.hasOwn(payload, key)) served[key] = payload[key];
  }
  return served;
}

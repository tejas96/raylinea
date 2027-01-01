import { PACK_KEYS, type PackKey } from './keys';
import type { MarketPack } from './pack';

/**
 * The ONE stored column of a pack version: every property a `PACK_KEYS` name, an
 * unauthored key absent rather than null. The interiors are opaque here — typed code
 * is the only writer today, so a read doubts the envelope and not the values.
 */
export type PackPayload = Partial<Record<PackKey, unknown>>;

/** A pack's authored keys, in `PACK_KEYS` order: what the store keeps and what a read serves. */
export function payloadOf(pack: MarketPack): PackPayload {
  const authored = new Map<string, unknown>(Object.entries(pack));
  const payload: PackPayload = {};
  for (const key of PACK_KEYS) {
    if (authored.has(key)) payload[key] = authored.get(key);
  }
  return payload;
}

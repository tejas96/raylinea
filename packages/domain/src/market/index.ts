/**
 * The market pack: the versioned unit, its keys, the envelope a row holds. Each key's content lives
 * in its own slice, as `format/` does; this folder holds what is true of every key and of the pack
 * as a whole.
 *
 * `packVersion`, `marketCode` and `revisionOf` are not exported on purpose. A consumer obtains
 * a version and a market from a pack, or from `parseStoredPack`, and never mints one.
 */
export { IN_MARKET, type MarketCode } from './code';
export { envelopeOf, type PackEnvelope } from './envelope';
export { PACK_KEYS, type PackKey, TENANT_READABLE_KEYS, type TenantReadableKey } from './keys';
export { marketOfPhone, type PhoneReach, phoneReach } from './of-phone';
export { IN_PACK, type MarketPack } from './pack';
export { type PackIssue, parseStoredPack, readStoredPack, type StoredPackRead } from './parser';
export { type PackPayload, payloadOf, tenantReadablePayload } from './payload';
export { nextEnvelope } from './publish';
export type { PackVersion } from './version';

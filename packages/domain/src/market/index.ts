/**
 * The market pack: the versioned unit, its keys, the envelope a row holds. Each key's content lives
 * in its own slice, as `format/` does; this folder holds what is true of every key and of the pack
 * as a whole.
 *
 * `packVersion`, `marketCode` and `revisionOf` are not exported on purpose. A consumer obtains
 * a version and a market from a pack, or from `parseStoredPack`, and never mints one.
 */
export type { MarketCode } from './code';
export { envelopeOf, type PackEnvelope } from './envelope';
export { PACK_KEYS, type PackKey } from './keys';
export { packLabels } from './labels';
export type { MarketPack } from './pack';
export { type PackIssue, parseStoredPack, readStoredPack, type StoredPackRead } from './parser';
export { type PackPayload, payloadOf } from './payload';
export { nextEnvelope } from './publish';
export { factsToConfirm, type PackSource } from './sources';
export type { PackVersion } from './version';

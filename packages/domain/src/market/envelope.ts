import type { MarketPack } from './pack';
import { type PackPayload, payloadOf } from './payload';
import { revisionOf } from './version';

/**
 * A pack as a row holds it: the market, the published ordinal, the instant, and ONE
 * payload. `market` is a plain string here because it is what the row carries; the brand and
 * the version are re-minted through their constructors when the envelope becomes a pack again,
 * which is the only place `as <Brand>` may happen (`CLAUDE.md` §8).
 */
export interface PackEnvelope {
  readonly market: string;
  readonly revision: number;
  /** ISO 8601 instant. Assigned by the publisher; this package holds no clock. */
  readonly publishedAt: string;
  readonly pack: PackPayload;
}

/** A pack as the store would hold it, at the revision the pack itself carries. */
export function envelopeOf(pack: MarketPack, publishedAt: string): PackEnvelope {
  return {
    market: pack.market,
    revision: revisionOf(pack.version),
    publishedAt,
    pack: payloadOf(pack),
  };
}

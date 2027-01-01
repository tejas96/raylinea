import { describe, expect, it } from 'vitest';
import { envelopeOf } from '../../src/market/envelope';
import { PACK_KEYS } from '../../src/market/keys';
import { IN_PACK } from '../../src/market/pack';

const PUBLISHED_AT = '2026-09-08T09:00:00.000Z';

describe('envelopeOf — a pack as a row holds it', () => {
  const envelope = envelopeOf(IN_PACK, PUBLISHED_AT);

  it('carries the market, the revision the pack names, and the instant it was given', () => {
    expect(envelope.market).toBe('IN');
    expect(envelope.revision).toBe(1);
    expect(envelope.publishedAt).toBe(PUBLISHED_AT);
  });

  it('holds nothing but pack keys — the market and the version are row columns, not payload', () => {
    const foreign = Object.keys(envelope.pack).filter((key) => !PACK_KEYS.some((k) => k === key));
    expect(foreign).toEqual([]);
  });
});

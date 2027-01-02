import { Inject, Injectable } from '@nestjs/common';
import type { Market, MarketPackRead } from '@raylinea/contracts';
import {
  type CompanyMarket,
  companyPack,
  type MarketPack,
  nextEnvelope,
  type PackEnvelope,
  payloadOf,
  readStoredPack,
  withOnlyCountry,
} from '@raylinea/domain';
import { PinoLogger } from 'nestjs-pino';
import { MarketPackAdminRepository } from './market.admin.repository';
import { MarketPackReferenceRepository } from './market.reference.repository';

/** What one publish did: the envelope it found, and the one it wrote — or null when nothing changed. */
export interface PublishOutcome {
  readonly current: PackEnvelope | null;
  readonly written: PackEnvelope | null;
}

/**
 * The pack's two paths. Every decision is domain's — whether a literal is a new revision — and this
 * only orders the reads and the one write around them.
 */
@Injectable()
export class MarketPackService {
  /** The versions whose undeclared properties are logged: once each, never on every read. */
  private readonly named = new Set<string>();

  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(MarketPackReferenceRepository) private readonly packs: MarketPackReferenceRepository,
    @Inject(MarketPackAdminRepository) private readonly publisher: MarketPackAdminRepository,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(MarketPackService.name);
  }

  /** One market's current pack: the envelope and its keys, of all countries or of the one that is named. */
  async current(marketCode: string, country?: string): Promise<MarketPackRead | null> {
    const envelope = await this.packs.currentEnvelope(marketCode);
    if (envelope === null) return null;
    const stored = this.stored(envelope);
    const pack = country === undefined ? stored : withOnlyCountry(stored, country);
    return {
      market: envelope.market,
      revision: envelope.revision,
      publishedAt: envelope.publishedAt,
      version: pack.version,
      // The PARSED pack's keys, never the raw row's: what is served is what was validated.
      ...payloadOf(pack),
    };
  }

  /** The pack that a company works by, with what it chose itself. An `Actor` is asked for as it is. */
  async packFor({ marketCode, own }: CompanyMarket): Promise<MarketPack> {
    const market = await this.packOf(marketCode);
    if (market === null) throw new Error(`no pack is published for ${marketCode}`);
    return companyPack(market.pack, own);
  }

  /** A market's own pack as typed values, where no company is known yet. */
  async packOf(marketCode: string): Promise<{ pack: MarketPack; revision: number } | null> {
    const envelope = await this.packs.currentEnvelope(marketCode);
    return envelope === null ? null : { pack: this.stored(envelope), revision: envelope.revision };
  }

  /** Every country with a published pack, by its English name. */
  async list(): Promise<Market[]> {
    const envelopes = await this.packs.currentEnvelopes();
    return envelopes
      .map((envelope) => {
        const { market, formats } = this.stored(envelope);
        return {
          marketCode: market,
          name: formats.name.en,
          currencyCode: formats.currency,
          dialCode: formats.phone.dialCode,
          isGeneral: formats.isGeneral,
          timeZone: formats.timeZone,
          languages: [...formats.languages],
        };
      })
      .sort((a, b) => (a.name < b.name ? -1 : 1));
  }

  /**
   * The stored row, parsed whole. A malformed row throws, so the request answers
   * `INTERNAL`; a property this code does not declare — a row newer than the code during a
   * rolling release — is dropped, never served, and logged once.
   */
  private stored(envelope: PackEnvelope): MarketPack {
    const { pack, dropped } = readStoredPack(envelope);
    if (dropped.length > 0 && !this.named.has(pack.version)) {
      this.named.add(pack.version);
      this.logger.warn(
        { market: envelope.market, revision: envelope.revision, dropped },
        'the stored pack carries properties this code does not declare',
      );
    }
    return pack;
  }

  /**
   * Publishes a typed literal as its market's next revision: revision 1 for a market
   * with none, the next number when the payload differs, nothing when it does not.
   *
   * The decision is domain's `nextEnvelope`; the ordering is the repository's, which holds the
   * read and the write under one per-market lock. Reading here and writing there would leave two
   * publishers computing the same revision — the race this shape exists to close.
   *
   * The next revision is read as the stored row will be before it is written: a malformed one
   * throws here, so it never becomes the market's current pack.
   */
  async publish(candidate: MarketPack, publishedAt: string): Promise<PublishOutcome> {
    return this.publisher.publishNext(candidate.market, (current) => {
      const next = nextEnvelope(candidate, current, publishedAt);
      if (next !== null) readStoredPack(next);
      return next;
    });
  }
}

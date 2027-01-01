import { Inject, Injectable } from '@nestjs/common';
import type { ProposalDocument } from '@raylinea/contracts';
import { copyOfPrintGrant } from '@raylinea/server/auth/print-grant';
import { ENV } from '@raylinea/server/env';
import { SettingsService } from '../settings/settings.public';
import { documentWire } from './internal/document-wire';
import type { ServedVersion } from './proposals.link.repository';
import { ProposalLinksRegistry } from './proposals.links.repository';
import { ProposalsPicturesService } from './proposals.pictures.service';
import { ProposalsPrintAdminRepository } from './proposals.print.admin.repository';
import { ProposalsVersionsRepository } from './proposals.versions.repository';

/**
 * A frozen version as the customer's side reads it: the print page behind its
 * grant, and the customer's link — the same mapping the operator's document goes through, with our
 * cost and the margin never in it and no user id on it.
 */
@Injectable()
export class ProposalsPrintService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(ProposalsPrintAdminRepository) private readonly owners: ProposalsPrintAdminRepository,
    @Inject(ProposalsVersionsRepository) private readonly versions: ProposalsVersionsRepository,
    @Inject(ProposalsPicturesService) private readonly pictures: ProposalsPicturesService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(ProposalLinksRegistry) private readonly links: ProposalLinksRegistry,
  ) {}

  /** The version a print grant names, or `null`: no such version, or a grant that does not hold. */
  async printable(versionId: string, grant: string, now: number): Promise<ProposalDocument | null> {
    const tokenId = copyOfPrintGrant(ENV.AUTH_TOKEN_SECRET, 'proposal', versionId, grant, now);
    if (tokenId === false) return null;
    const tenantId = await this.owners.tenantOf(versionId);
    if (tenantId === null) return null;
    const version = await this.versions.byId(tenantId, versionId);
    if (version === null) return null;
    return this.documentOf(tenantId, version, this.links.addressOfToken(tokenId));
  }

  /**
   * A served version's document, as the customer's link and the print page draw it. `customerLink` is for
   * paper alone: a reader on a link is on it already.
   */
  async documentOf(
    tenantId: string,
    version: ServedVersion,
    customerLink: string | null,
  ): Promise<ProposalDocument> {
    const pack = await this.settings.packOf(tenantId);
    return documentWire(
      version.snapshot,
      {
        number: version.number,
        version: version.version,
        date: version.generatedAt,
        ...(await this.pictures.ofDocument(tenantId, version.snapshot)),
        customerLink,
        preparedByUserId: null,
      },
      { minorUnitDigits: pack.formats.minorUnitDigits, seesCost: false },
    );
  }
}

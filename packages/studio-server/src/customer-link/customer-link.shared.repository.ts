import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { TenantPool } from '@raylinea/db/studio';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { type ProposalLinks, ProposalLinksRegistry } from '../proposals/proposals.public';
import {
  customersLinkOf,
  liveTokenOf,
  mintForCustomer,
  tokenOnPaper,
} from './customer-link.mint.repository';
import { linkAddressOf } from './internal/link-secret';

/**
 * What sharing asks of this module: a share mints the customer's own link,
 * where none is live, on the share's transaction; a share's message and the proposal's paper carry that link's address. Registered
 * with the proposals module when this one starts, so proposals never imports it.
 */
@Injectable()
export class SharedProposalLinks implements ProposalLinks, OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(TENANT_DB) private readonly db: TenantPool,
    @Inject(ProposalLinksRegistry) private readonly registry: ProposalLinksRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  mintForCustomer(...ask: Parameters<ProposalLinks['mintForCustomer']>): Promise<void> {
    return mintForCustomer(...ask);
  }

  addressOf(tenantId: string, dealId: string): Promise<string | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const own = await customersLinkOf(tx, tenantId, dealId);
      const tokenId = own === null ? null : await liveTokenOf(tx, tenantId, own.id);
      return tokenId === null ? null : linkAddressOf(tokenId);
    });
  }

  tokenOnPaper(tenantId: string, dealId: string): Promise<string | null> {
    return this.db.withTenantTransaction(tenantId, (tx) => tokenOnPaper(tx, tenantId, dealId));
  }

  addressOfToken(tokenId: string): string {
    return linkAddressOf(tokenId);
  }
}
